import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';

const HomePage: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();
  
  useEffect(() => {
    // Add Google Analytics tracking code
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-MEASUREMENT_ID';
    document.head.appendChild(script);
    
    // Extend Window interface to include dataLayer
    interface WindowWithDataLayer extends Window {
      dataLayer: any[];
    }
    
    // Type assertion for window object
    const windowWithDataLayer = window as unknown as WindowWithDataLayer;
    windowWithDataLayer.dataLayer = windowWithDataLayer.dataLayer || [];
    
    function gtag(...args: any[]) {
      windowWithDataLayer.dataLayer.push(args);
    }
    
    gtag('js', new Date());
    gtag('config', 'G-MEASUREMENT_ID');
    
    return () => {
      document.head.removeChild(script);
    };
  }, []);

  // Animation variants
  const fadeIn = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.6 } }
  };
  
  const staggerChildren = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };
  
  const slideUp = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.5 } }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={fadeIn}
      className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50"
    >
      <Helmet>
        <title>AROGYAM - Your Complete Healthcare Solution</title>
        <meta name="description" content="Access doctors, medicines, and lab tests all in one place. Book appointments, order medicines, and manage your health records easily." />
        <meta name="keywords" content="healthcare, doctors, telemedicine, medicine delivery, lab tests, health records" />
        <meta property="og:title" content="AROGYAM - Your Complete Healthcare Solution" />
        <meta property="og:description" content="Access doctors, medicines, and lab tests all in one place. Book appointments, order medicines, and manage your health records easily." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://healthcare-platform.com" />
        <meta property="og:image" content="https://healthcare-platform.com/og-image.jpg" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AROGYAM - Your Complete Healthcare Solution" />
        <meta name="twitter:description" content="Access doctors, medicines, and lab tests all in one place. Book appointments, order medicines, and manage your health records easily." />
        <meta name="twitter:image" content="https://healthcare-platform.com/twitter-image.jpg" />
        <link rel="canonical" href="https://healthcare-platform.com" />
      </Helmet>
      
      {/* Navigation removed: using global Navbar */}

      {/* Hero Section */}
      <motion.div 
        variants={staggerChildren}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20"
      >
        <div className="text-center relative z-10">
          <motion.h1 
            variants={slideUp}
            className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl"
          >
            <span className="block mb-2">Your Health,</span>
            <span className="block text-primary-600 relative inline-block">
              Our Priority
              <span className="absolute -bottom-1 left-0 right-0 h-3 bg-secondary-200 -z-10 transform -skew-x-12 opacity-50 mx-auto w-3/4"></span>
            </span>
          </motion.h1>
          <motion.p 
            variants={slideUp}
            className="mt-6 max-w-md mx-auto text-base text-gray-600 sm:text-lg md:mt-8 md:text-xl md:max-w-3xl leading-relaxed"
          >
            Book appointments, consult doctors online, order medicines, and manage your health records - all in one platform.
          </motion.p>
          <motion.div 
            variants={slideUp}
            className="mt-8 max-w-md mx-auto sm:flex sm:justify-center md:mt-10"
          >
            <div className="rounded-md shadow transform transition-transform hover:scale-105">
              <Link
                to="/doctors"
                className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 md:py-4 md:text-lg md:px-10 transition-colors duration-300"
              >
                Find a Doctor
              </Link>
            </div>
            {!isAuthenticated && (
              <div className="mt-3 rounded-md shadow sm:mt-0 sm:ml-3 transform transition-transform hover:scale-105">
                <Link
                  to="/register"
                  className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-primary-600 bg-white hover:bg-gray-50 md:py-4 md:text-lg md:px-10 transition-colors duration-300"
                >
                  Get Started
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* Features Section */}
      <motion.div className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerChildren}
            className="lg:text-center"
          >
            <motion.h2 
              variants={slideUp}
              className="text-base text-primary-600 font-semibold tracking-wide uppercase"
            >
              Features
            </motion.h2>
            <motion.p 
              variants={slideUp}
              className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl"
            >
              Complete Healthcare Solution
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={staggerChildren}
            className="mt-10"
          >
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
              <motion.div 
                variants={slideUp}
                className="text-center transform transition-all duration-300 hover:scale-105 hover:shadow-xl focus-within:shadow-xl"
              >
                <Link to="/doctors" className="block outline-none rounded-lg focus:ring-2 focus:ring-primary-500" aria-label="Find doctors">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-gradient-to-r from-primary-500 to-primary-600 text-white mx-auto shadow-lg">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <h3 className="mt-4 text-lg font-medium text-gray-900">
                  Doctor Consultation
                </h3>
                <p className="mt-2 text-base text-gray-500">
                  Book appointments and consult with qualified doctors online or in-person.
                </p>
                  <span className="inline-block mt-3 text-primary-600 hover:text-primary-700 font-medium">Explore Doctors →</span>
                </Link>
              </motion.div>

              <motion.div 
                variants={slideUp}
                className="text-center transform transition-all duration-300 hover:scale-105 hover:shadow-xl focus-within:shadow-xl"
              >
                <Link to="/prescriptions" className="block outline-none rounded-lg focus:ring-2 focus:ring-primary-500" aria-label="View prescriptions">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-gradient-to-r from-primary-500 to-primary-600 text-white mx-auto shadow-lg">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </div>
                <h3 className="mt-4 text-lg font-medium text-gray-900">
                  Digital Prescriptions
                </h3>
                <p className="mt-2 text-base text-gray-500">
                  Get digital prescriptions and order medicines directly from our platform.
                </p>
                  <span className="inline-block mt-3 text-primary-600 hover:text-primary-700 font-medium">My Prescriptions →</span>
                </Link>
              </motion.div>

              <motion.div 
                variants={slideUp}
                className="text-center transform transition-all duration-300 hover:scale-105 hover:shadow-xl focus-within:shadow-xl"
              >
                <Link to="/lab-tests" className="block outline-none rounded-lg focus:ring-2 focus:ring-primary-500" aria-label="Book lab tests">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-gradient-to-r from-primary-500 to-primary-600 text-white mx-auto shadow-lg">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="mt-4 text-lg font-medium text-gray-900">
                  Lab Tests
                </h3>
                <p className="mt-2 text-base text-gray-500">
                  Book lab tests with home sample collection and get reports online.
                </p>
                  <span className="inline-block mt-3 text-primary-600 hover:text-primary-700 font-medium">Book Lab Tests →</span>
                </Link>
              </motion.div>

              <motion.div 
                variants={slideUp}
                className="text-center transform transition-all duration-300 hover:scale-105 hover:shadow-xl"
              >
                <Link to="/blogs" className="block">
                  <div className="flex items-center justify-center h-12 w-12 rounded-md bg-gradient-to-r from-primary-500 to-primary-600 text-white mx-auto shadow-lg">
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-medium text-gray-900">
                    Health Blog
                  </h3>
                  <p className="mt-2 text-base text-gray-500">
                    Read expert health articles and tips from our qualified doctors.
                  </p>
                </Link>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </motion.div>
      
      {/* Testimonials Section */}
      <div className="py-16 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerChildren}
            className="lg:text-center mb-10"
          >
            <motion.h2 
              variants={slideUp}
              className="text-base text-primary-600 font-semibold tracking-wide uppercase"
            >
              Testimonials
            </motion.h2>
            <motion.p 
              variants={slideUp}
              className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl"
            >
              What our users say
            </motion.p>
          </motion.div>
          
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={staggerChildren}
            className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
          >
            {/* Testimonial 1 */}
            <motion.div 
              variants={slideUp}
              className="bg-white rounded-lg shadow-lg p-6 border border-gray-100 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary-600">RK</span>
                </div>
                <div className="ml-4">
                  <h4 className="text-lg font-medium text-gray-900">Rahul Kumar</h4>
                  <p className="text-sm text-gray-500">Patient</p>
                </div>
              </div>
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118l-2.8-2.034c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-gray-600 italic">"The video consultation feature saved me so much time. I got medical advice from a specialist without having to travel or wait in a clinic. Highly recommended!"</p>
            </motion.div>
            
            {/* Testimonial 2 */}
            <motion.div 
              variants={slideUp}
              className="bg-white rounded-lg shadow-lg p-6 border border-gray-100 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary-600">SP</span>
                </div>
                <div className="ml-4">
                  <h4 className="text-lg font-medium text-gray-900">Dr. Sanjay Patel</h4>
                  <p className="text-sm text-gray-500">Cardiologist</p>
                </div>
              </div>
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118l-2.8-2.034c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-gray-600 italic">"This platform has streamlined my practice. The digital prescription system and patient management tools have reduced administrative work, allowing me to focus more on patient care."</p>
            </motion.div>
            
            {/* Testimonial 3 */}
            <motion.div 
              variants={slideUp}
              className="bg-white rounded-lg shadow-lg p-6 border border-gray-100 transform transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary-600">AM</span>
                </div>
                <div className="ml-4">
                  <h4 className="text-lg font-medium text-gray-900">Anita Mehta</h4>
                  <p className="text-sm text-gray-500">Hospital Administrator</p>
                </div>
              </div>
              <div className="flex mb-4">
                {[...Array(4)].map((_, i) => (
                  <svg key={i} className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118l-2.8-2.034c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
                <svg className="h-5 w-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118l-2.8-2.034c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <p className="text-gray-600 italic">"The hospital dashboard provides excellent oversight of our operations. The bed management system has improved our efficiency, and the department analytics help us make data-driven decisions."</p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Call to Action */}
      <motion.div 
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={fadeIn}
        className="bg-primary-600 py-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <motion.h2 
              variants={slideUp}
              className="text-3xl font-extrabold text-white sm:text-4xl"
            >
              Ready to take control of your healthcare?
            </motion.h2>
            <motion.p 
              variants={slideUp}
              className="mt-4 text-lg leading-6 text-primary-100"
            >
              Join thousands of satisfied users on our platform today.
            </motion.p>
            <motion.div 
              variants={slideUp}
              className="mt-8 flex justify-center"
            >
              <div className="inline-flex rounded-md shadow">
                <Link
                  to={isAuthenticated ? "/dashboard" : "/register"}
                  className="inline-flex items-center justify-center px-5 py-3 border border-transparent text-base font-medium rounded-md text-primary-600 bg-white hover:bg-primary-50 transition-colors duration-300 transform hover:scale-105"
                >
                  {isAuthenticated ? "Go to Dashboard" : "Sign Up Now"}
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Footer removed: using global Footer component */}
    </motion.div>
  );
};

export default HomePage;
