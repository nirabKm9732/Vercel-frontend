import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { blogService } from '../services/blogService';
import { Blog, BlogComment, User } from '../types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

const BlogDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const { user, isAuthenticated } = useAuthStore();
  const toast = useToastStore();

  useEffect(() => {
    if (id) {
      fetchBlog();
    }
  }, [id]);

  const fetchBlog = async () => {
    try {
      setLoading(true);
      const response = await blogService.getById(id!);
      if (response.success && response.data) {
        const blogData = response.data.blog;
        setBlog(blogData);
        setLikeCount(blogData.likes.length);
        
        // Check if user has liked this blog
        if (user && blogData.likes) {
          const hasLiked = blogData.likes.some(
            (like: any) => 
              (typeof like.user === 'object' && like.user?._id === user._id) ||
              (typeof like.user === 'string' && like.user === user._id)
          );
          setLiked(hasLiked);
        }
      }
    } catch (error: any) {
      toast.show(error.message || 'Failed to load blog', 'error');
      navigate('/blogs');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated) {
      toast.show('Please login to like posts', 'error');
      navigate('/login');
      return;
    }

    try {
      const response = await blogService.toggleLike(id!);
      if (response.success && response.data) {
        setLiked(response.data.liked);
        setLikeCount(response.data.likeCount);
      }
    } catch (error: any) {
      toast.show(error.message || 'Failed to like post', 'error');
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      toast.show('Please login to comment', 'error');
      navigate('/login');
      return;
    }

    if (!commentText.trim()) {
      toast.show('Please enter a comment', 'error');
      return;
    }

    try {
      setSubmittingComment(true);
      const response = await blogService.addComment(id!, commentText);
      if (response.success) {
        setCommentText('');
        toast.show('Comment added successfully', 'success');
        // Refresh blog to get updated comments
        await fetchBlog();
      }
    } catch (error: any) {
      toast.show(error.message || 'Failed to add comment', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      const response = await blogService.deleteComment(id!, commentId);
      if (response.success) {
        toast.show('Comment deleted successfully', 'success');
        await fetchBlog();
      }
    } catch (error: any) {
      toast.show(error.message || 'Failed to delete comment', 'error');
    }
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatDateTime = (date: Date | string) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getAuthorName = (author: any) => {
    if (typeof author === 'object' && author !== null) {
      return `Dr. ${author.firstName} ${author.lastName}`;
    }
    return 'Doctor';
  };

  const getUserName = (commentUser: any) => {
    if (typeof commentUser === 'object' && commentUser !== null) {
      return `${commentUser.firstName} ${commentUser.lastName}`;
    }
    return 'User';
  };

  const canDeleteComment = (comment: BlogComment) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (blog && typeof blog.author === 'object' && blog.author?._id === user._id) return true;
    if (typeof comment.user === 'object' && comment.user?._id === user._id) return true;
    if (typeof comment.user === 'string' && comment.user === user._id) return true;
    return false;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Blog not found</h2>
          <Link to="/blogs" className="text-primary-600 hover:text-primary-700">
            Back to blogs
          </Link>
        </div>
      </div>
    );
  }

  const author = typeof blog.author === 'object' ? blog.author : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{blog.title} - Health Blog</title>
        <meta name="description" content={blog.summary} />
      </Helmet>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center text-gray-600 hover:text-primary-600 mb-6"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Blogs
        </button>

        {/* Blog Content */}
        <article className="bg-white rounded-lg shadow-md overflow-hidden">
          {blog.featuredImage && (
            <div className="h-96 bg-gray-200 overflow-hidden">
              <img
                src={blog.featuredImage}
                alt={blog.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-8">
            {/* Header */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-3 py-1 text-sm font-semibold text-primary-600 bg-primary-100 rounded">
                  {blog.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </span>
                <span className="text-sm text-gray-500">{blog.readTime} min read</span>
              </div>
              <h1 className="text-4xl font-bold text-gray-900 mb-4">{blog.title}</h1>
              
              {/* Author Info */}
              <div className="flex items-center gap-4 mb-6">
                {author?.profileImage && (
                  <img
                    src={author.profileImage}
                    alt={getAuthorName(blog.author)}
                    className="w-12 h-12 rounded-full"
                  />
                )}
                <div>
                  <p className="font-semibold text-gray-900">{getAuthorName(blog.author)}</p>
                  {author?.specialization && (
                    <p className="text-sm text-gray-600">{author.specialization}</p>
                  )}
                  <p className="text-sm text-gray-500">{formatDate(blog.createdAt)}</p>
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 text-sm text-gray-600 border-b pb-6">
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-2 ${liked ? 'text-red-600' : 'text-gray-600'} hover:text-red-600 transition-colors`}
                >
                  <svg
                    className={`w-5 h-5 ${liked ? 'fill-current' : ''}`}
                    fill={liked ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                    />
                  </svg>
                  <span>{likeCount}</span>
                </button>
                <span className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  {blog.views} views
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  {blog.comments.length} comments
                </span>
              </div>
            </div>

            {/* Content */}
            <div className="prose max-w-none mb-8">
              <div className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {blog.content}
              </div>
            </div>

            {/* Tags */}
            {blog.tags && blog.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {blog.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </article>

        {/* Comments Section */}
        <div className="mt-8 bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Comments ({blog.comments.length})
          </h2>

          {/* Comment Form */}
          {isAuthenticated ? (
            <form onSubmit={handleCommentSubmit} className="mb-8">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Ask a question or share your thoughts..."
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-4"
              />
              <button
                type="submit"
                disabled={submittingComment || !commentText.trim()}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submittingComment ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          ) : (
            <div className="mb-8 p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-gray-600 mb-2">Please login to comment</p>
              <Link
                to="/login"
                className="text-primary-600 hover:text-primary-700 font-semibold"
              >
                Login
              </Link>
            </div>
          )}

          {/* Comments List */}
          <div className="space-y-6">
            {blog.comments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No comments yet. Be the first to comment!</p>
            ) : (
              blog.comments
                .filter((comment) => comment.isApproved)
                .map((comment) => {
                  const commentUser = typeof comment.user === 'object' ? comment.user : null;
                  return (
                    <div key={comment._id} className="border-b border-gray-200 pb-6 last:border-0">
                      <div className="flex items-start gap-4">
                        {commentUser?.profileImage ? (
                          <img
                            src={commentUser.profileImage}
                            alt={getUserName(comment.user)}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                            <span className="text-primary-600 font-semibold">
                              {getUserName(comment.user).charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <p className="font-semibold text-gray-900">
                                {getUserName(comment.user)}
                              </p>
                              <p className="text-sm text-gray-500">
                                {formatDateTime(comment.commentedAt)}
                              </p>
                            </div>
                            {canDeleteComment(comment) && (
                              <button
                                onClick={() => handleDeleteComment(comment._id)}
                                className="text-red-600 hover:text-red-700 text-sm"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          <p className="text-gray-700 whitespace-pre-wrap">{comment.comment}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogDetailPage;

