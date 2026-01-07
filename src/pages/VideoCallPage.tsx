import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AgoraRTC, { IAgoraRTCClient, ILocalAudioTrack, ILocalVideoTrack, IAgoraRTCRemoteUser } from 'agora-rtc-sdk-ng';
import videoService from '../services/videoService';
import appointmentService from '../services/appointmentService';
import useToastStore from '../store/toastStore';
import { useAuthStore } from '../store/authStore';

const VideoCallPage: React.FC = () => {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const toast = useToastStore();
  const { user } = useAuthStore();

  const localVideoRef = useRef<HTMLDivElement>(null);
  const remoteVideoRef = useRef<HTMLDivElement>(null);
  
  const [client, setClient] = useState<IAgoraRTCClient | null>(null);
  const [localAudioTrack, setLocalAudioTrack] = useState<ILocalAudioTrack | null>(null);
  const [localVideoTrack, setLocalVideoTrack] = useState<ILocalVideoTrack | null>(null);
  const [remoteUser, setRemoteUser] = useState<IAgoraRTCRemoteUser | null>(null);
  
  const [isJoined, setIsJoined] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appointmentInfo, setAppointmentInfo] = useState<any>(null);

  useEffect(() => {
    if (!appointmentId) {
      setError('Appointment ID is required');
      setLoading(false);
      return;
    }

    let isMounted = true;
    let currentClient: IAgoraRTCClient | null = null;
    let currentAudioTrack: ILocalAudioTrack | null = null;
    let currentVideoTrack: ILocalVideoTrack | null = null;
    let initializationStarted = false;
    const abortController = new AbortController();

    const initializeCall = async () => {
      // Prevent multiple initializations
      if (initializationStarted) {
        console.warn('Video call initialization already in progress');
        return;
      }
      initializationStarted = true;
      try {
        // Fetch appointment details with abort signal
        const appointmentRes = await appointmentService.getById(appointmentId!);
        if (abortController.signal.aborted) return;
        
        const appointment = appointmentRes.data?.appointment;
        
        if (!appointment) {
          if (isMounted) {
            setError('Appointment not found');
            setLoading(false);
          }
          return;
        }

        if (isMounted) {
          setAppointmentInfo(appointment);
        }

        if (appointment.payment?.finalPaymentStatus !== 'paid') {
          if (isMounted) {
            setError('Remaining payment is pending. Please complete the payment before joining the video consultation.');
            setLoading(false);
          }
          return;
        }

        // Get Agora token with error handling
        let tokenRes;
        try {
          tokenRes = await videoService.getAgoraToken(appointmentId);
          if (abortController.signal.aborted) return;
        } catch (tokenError: any) {
          if (abortController.signal.aborted) return;
          console.error('Failed to get Agora token:', tokenError);
          if (isMounted) {
            const errorMsg = tokenError?.response?.data?.message || tokenError?.message || 'Failed to get video call credentials';
            setError(errorMsg);
            setLoading(false);
            // Don't show multiple toasts for Agora config errors
            if (!errorMsg.includes('Agora') && !errorMsg.includes('appid') && !errorMsg.includes('vendor key')) {
              toast.show(errorMsg, 'error');
            }
          }
          return;
        }
        
        if (!tokenRes?.data || !tokenRes.data.appId || !tokenRes.data.token) {
          if (isMounted) {
            setError('Failed to get video call credentials. Please check Agora configuration.');
            setLoading(false);
          }
          return;
        }

        const { appId, channelName, token, uid } = tokenRes.data;

        // Create Agora client
        const agoraClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
        currentClient = agoraClient;
        
        if (isMounted) {
          setClient(agoraClient);
        }

        // Set up event handlers
        agoraClient.on('user-published', async (user, mediaType) => {
          try {
            await agoraClient.subscribe(user, mediaType);
            
            if (mediaType === 'video') {
              if (isMounted) {
                setRemoteUser(user);
              }
              // Play remote video
              if (remoteVideoRef.current) {
                user.videoTrack?.play(remoteVideoRef.current);
              }
            }
            
            if (mediaType === 'audio') {
              user.audioTrack?.play();
            }
      } catch (e) {
            console.error('Error handling user-published:', e);
          }
        });

        agoraClient.on('user-unpublished', (user, mediaType) => {
          if (mediaType === 'video' && isMounted) {
            setRemoteUser(null);
          }
        });

        agoraClient.on('user-left', () => {
          if (isMounted) {
            setRemoteUser(null);
          }
        });

        // Join channel
        await agoraClient.join(appId, channelName, token, uid);

        // Create and publish local tracks
        try {
          const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
          const videoTrack = await AgoraRTC.createCameraVideoTrack();
          
          currentAudioTrack = audioTrack;
          currentVideoTrack = videoTrack;
          
          if (isMounted) {
            setLocalAudioTrack(audioTrack);
            setLocalVideoTrack(videoTrack);
          }

          // Play local video
          if (localVideoRef.current) {
            videoTrack.play(localVideoRef.current);
          }

          // Publish tracks
          await agoraClient.publish([audioTrack, videoTrack]);

          if (isMounted) {
            setIsJoined(true);
            setLoading(false);
          }

          // Notify backend that call started (non-blocking)
          videoService.startCall(appointmentId).catch((e) => {
            console.error('Failed to notify backend of call start:', e);
            // Don't show error to user - call is already started
          });
        } catch (mediaError: any) {
          console.error('Error accessing media devices:', mediaError);
          if (isMounted) {
            setError(mediaError.message || 'Failed to access camera/microphone. Please check permissions.');
            setLoading(false);
            toast.show('Camera/microphone access denied. Please allow permissions and try again.', 'error');
          }
          // Clean up client if media access fails
          if (currentClient) {
            await currentClient.leave();
          }
        }
      } catch (err: any) {
        console.error('Error initializing call:', err);
        if (isMounted) {
          let errorMsg = 'Failed to initialize video call';
          
          // Handle different error types
          if (err?.response?.data?.message) {
            errorMsg = err.response.data.message;
          } else if (err?.message) {
            errorMsg = err.message;
          } else if (err?.code === 'NETWORK_ERROR' || !err?.response) {
            errorMsg = 'Network error. Please check your internet connection and try again.';
          }
          
          setError(errorMsg);
          setLoading(false);
          
          // Only show toast if it's not already an Agora config error (to avoid duplicates)
          if (!errorMsg.includes('Agora') && !errorMsg.includes('appid') && !errorMsg.includes('vendor key')) {
            toast.show(errorMsg, 'error');
          }
        }
      } finally {
        initializationStarted = false;
      }
    };

    initializeCall();

    // Cleanup on unmount
    return () => {
      isMounted = false;
      abortController.abort(); // Cancel any pending requests
      const cleanup = async () => {
      try {
          if (currentAudioTrack) {
            currentAudioTrack.stop();
            currentAudioTrack.close();
          }
          if (currentVideoTrack) {
            currentVideoTrack.stop();
            currentVideoTrack.close();
          }
          if (currentClient) {
            await currentClient.leave();
          }
        } catch (e) {
          console.error('Error during cleanup:', e);
        }
      };
      cleanup();
    };
  }, [appointmentId]); // Removed toast from dependencies to prevent re-initialization

  const handleLeaveCall = async () => {
    try {
      if (localAudioTrack) {
        localAudioTrack.stop();
        localAudioTrack.close();
      }
      if (localVideoTrack) {
        localVideoTrack.stop();
        localVideoTrack.close();
      }
      if (client) {
        await client.leave();
        }

      if (appointmentId) {
        const endCallRes = await videoService.endCall(appointmentId);
        
        // Check if prescription was created
        if (endCallRes?.data?.prescriptionCreated) {
          if (user?.role === 'doctor') {
            toast.show('Prescription generated. You can now edit it to add medications.', 'success');
            // Redirect doctor to edit prescription
            if (endCallRes?.data?.prescriptionId) {
              navigate(`/prescriptions/edit/${endCallRes.data.prescriptionId}`);
              return;
            }
          } else if (user?.role === 'patient') {
            toast.show('Your prescription has been generated. Check your prescriptions page.', 'success');
          }
        }
      }

      navigate('/dashboard');
    } catch (err: any) {
      console.error('Error leaving call:', err);
      toast.show('Error ending call', 'error');
    }
  };

  const toggleMute = () => {
    if (localAudioTrack) {
      if (isMuted) {
        localAudioTrack.setEnabled(true);
      } else {
        localAudioTrack.setEnabled(false);
      }
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localVideoTrack) {
      if (isVideoOff) {
        localVideoTrack.setEnabled(true);
      } else {
        localVideoTrack.setEnabled(false);
      }
      setIsVideoOff(!isVideoOff);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Initializing video call...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="bg-red-900 bg-opacity-50 border border-red-700 rounded-lg p-6 mb-4">
            <h2 className="text-xl font-semibold text-red-400 mb-2">Video Call Error</h2>
            <p className="text-red-300 mb-4">{error}</p>
            {(error.includes('Agora') || error.includes('appid') || error.includes('vendor key') || error.includes('MISSING_AGORA_CONFIG') || error.includes('INVALID_AGORA_CONFIG')) && (
              <div className="text-sm text-red-400 mt-4 space-y-2">
                <p className="font-semibold">Setup Required:</p>
                <ol className="list-decimal list-inside space-y-1 text-left ml-4">
                  <li>Sign up at <a href="https://www.agora.io/" target="_blank" rel="noopener noreferrer" className="underline">agora.io</a></li>
                  <li>Create a new project in the Agora Console</li>
                  <li>Get your App ID and App Certificate</li>
                  <li>Add them to your backend <code className="bg-gray-800 px-1 rounded">.env</code> file:</li>
                </ol>
                <div className="bg-gray-800 p-3 rounded mt-2 text-left font-mono text-xs">
                  <div>AGORA_APP_ID=your_app_id</div>
                  <div>AGORA_APP_CERTIFICATE=your_certificate</div>
                </div>
                <p className="mt-2">Then restart your backend server.</p>
              </div>
            )}
            {error.includes('permission') && (
              <p className="text-sm text-red-400 mt-2">
                Please allow camera and microphone permissions in your browser settings and refresh the page.
              </p>
            )}
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Go Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const otherParty = appointmentInfo?.doctor?._id === user?._id 
    ? appointmentInfo?.patient 
    : appointmentInfo?.doctor;

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-semibold">Video Consultation</h1>
          {otherParty && (
            <p className="text-sm text-gray-400">
              {otherParty.firstName} {otherParty.lastName}
            </p>
          )}
        </div>
        <button
          onClick={handleLeaveCall}
          className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg"
        >
          End Call
        </button>
      </div>

      {/* Video Grid */}
      <div className="relative h-[calc(100vh-200px)] p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
          {/* Remote Video */}
          <div className="relative bg-gray-800 rounded-lg overflow-hidden">
            <div
              ref={remoteVideoRef}
              className="w-full h-full"
              style={{ minHeight: '400px' }}
            />
            {!remoteUser?.videoTrack && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <div className="text-center">
                  <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    {otherParty?.profileImage ? (
                      <img
                        src={otherParty.profileImage}
                        alt={otherParty.firstName}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl">
                        {otherParty?.firstName?.[0] || 'U'}
                      </span>
                    )}
                  </div>
                  <p className="text-gray-400">Waiting for {otherParty?.firstName || 'participant'} to join...</p>
                </div>
              </div>
            )}
            {remoteUser?.videoTrack && (
              <div className="absolute top-4 left-4 z-10">
                <span className="bg-black bg-opacity-50 px-3 py-1 rounded">
                  {otherParty?.firstName} {otherParty?.lastName}
                </span>
              </div>
            )}
          </div>

          {/* Local Video */}
          <div className="relative bg-gray-800 rounded-lg overflow-hidden">
            <div
              ref={localVideoRef}
              className="w-full h-full"
              style={{ minHeight: '400px' }}
            />
            <div className="absolute top-4 left-4">
              <span className="bg-black bg-opacity-50 px-3 py-1 rounded">
                You {isMuted && '(Muted)'} {isVideoOff && '(Camera Off)'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="fixed bottom-0 left-0 right-0 bg-gray-800 p-4 flex justify-center space-x-4">
        <button
          onClick={toggleMute}
          className={`px-6 py-3 rounded-lg ${
            isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
          }`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? '🔇' : '🎤'}
        </button>
        <button
          onClick={toggleVideo}
          className={`px-6 py-3 rounded-lg ${
            isVideoOff ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'
          }`}
          title={isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
        >
          {isVideoOff ? '📷' : '📹'}
        </button>
        <button
          onClick={handleLeaveCall}
          className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg"
        >
          End Call
        </button>
      </div>

    </div>
  );
};

export default VideoCallPage;
