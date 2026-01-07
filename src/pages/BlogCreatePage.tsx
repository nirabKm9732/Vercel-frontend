import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { blogService } from '../services/blogService';
import { Blog } from '../types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

const BlogCreatePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const toast = useToastStore();
  const isEditMode = !!id;

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    summary: '',
    category: 'general_health',
    tags: '',
    featuredImage: '',
    isPublished: false
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditMode);

  const categories = [
    { value: 'general_health', label: 'General Health' },
    { value: 'nutrition', label: 'Nutrition' },
    { value: 'mental_health', label: 'Mental Health' },
    { value: 'fitness', label: 'Fitness' },
    { value: 'disease_prevention', label: 'Disease Prevention' },
    { value: 'treatment_updates', label: 'Treatment Updates' },
    { value: 'medical_research', label: 'Medical Research' },
    { value: 'other', label: 'Other' }
  ];

  useEffect(() => {
    if (user?.role !== 'doctor') {
      toast.show('Only doctors can create blog posts', 'error');
      navigate('/blogs');
      return;
    }

    if (isEditMode) {
      fetchBlog();
    }
  }, [id, user]);

  const fetchBlog = async () => {
    try {
      setFetching(true);
      const response = await blogService.getById(id!);
      if (response.success && response.data) {
        const blog = response.data.blog;
        
        // Check if user is the author
        const authorId = typeof blog.author === 'object' ? blog.author._id : blog.author;
        if (authorId !== user?._id && user?.role !== 'admin') {
          toast.show('You can only edit your own posts', 'error');
          navigate('/blogs');
          return;
        }

        setFormData({
          title: blog.title,
          content: blog.content,
          summary: blog.summary,
          category: blog.category,
          tags: blog.tags.join(', '),
          featuredImage: blog.featuredImage || '',
          isPublished: blog.isPublished
        });
      }
    } catch (error: any) {
      toast.show(error.message || 'Failed to load blog', 'error');
      navigate('/blogs');
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.content.trim()) {
      toast.show('Please fill in all required fields', 'error');
      return;
    }

    if (formData.summary.length > 300) {
      toast.show('Summary must be less than 300 characters', 'error');
      return;
    }

    try {
      setLoading(true);
      const tagsArray = formData.tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

      const blogData = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        summary: formData.summary.trim() || formData.content.substring(0, 300),
        category: formData.category,
        tags: tagsArray,
        featuredImage: formData.featuredImage.trim(),
        isPublished: formData.isPublished
      };

      let response;
      if (isEditMode) {
        response = await blogService.update(id!, blogData);
      } else {
        response = await blogService.create(blogData);
      }

      if (response.success) {
        toast.show(
          isEditMode ? 'Blog post updated successfully' : 'Blog post created successfully',
          'success'
        );
        navigate(`/blogs/${response.data?.blog._id || id}`);
      }
    } catch (error: any) {
      toast.show(
        error.message || (isEditMode ? 'Failed to update blog' : 'Failed to create blog'),
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{isEditMode ? 'Edit Blog Post' : 'Create Blog Post'} - Health Blog</title>
      </Helmet>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/blogs"
            className="inline-flex items-center text-gray-600 hover:text-primary-600 mb-4"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Blogs
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            {isEditMode ? 'Edit Blog Post' : 'Create New Blog Post'}
          </h1>
          <p className="mt-2 text-gray-600">
            Share your health expertise with patients and the community
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8 space-y-6">
          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="Enter blog post title"
            />
          </div>

          {/* Summary */}
          <div>
            <label htmlFor="summary" className="block text-sm font-medium text-gray-700 mb-2">
              Summary <span className="text-gray-500 text-xs">(max 300 characters)</span>
            </label>
            <textarea
              id="summary"
              name="summary"
              value={formData.summary}
              onChange={handleChange}
              maxLength={300}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="Brief summary of the article (optional, will be auto-generated if empty)"
            />
            <p className="mt-1 text-sm text-gray-500">
              {formData.summary.length}/300 characters
            </p>
          </div>

          {/* Category */}
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Content */}
          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
              Content <span className="text-red-500">*</span>
            </label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              required
              rows={15}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono text-sm"
              placeholder="Write your blog post content here..."
            />
            <p className="mt-1 text-sm text-gray-500">
              {formData.content.split(/\s+/).filter(word => word.length > 0).length} words
            </p>
          </div>

          {/* Tags */}
          <div>
            <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-2">
              Tags
            </label>
            <input
              type="text"
              id="tags"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="Enter tags separated by commas (e.g., health, nutrition, wellness)"
            />
            <p className="mt-1 text-sm text-gray-500">
              Separate tags with commas
            </p>
          </div>

          {/* Featured Image URL */}
          <div>
            <label htmlFor="featuredImage" className="block text-sm font-medium text-gray-700 mb-2">
              Featured Image URL
            </label>
            <input
              type="url"
              id="featuredImage"
              name="featuredImage"
              value={formData.featuredImage}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="https://example.com/image.jpg"
            />
            {formData.featuredImage && (
              <div className="mt-4">
                <img
                  src={formData.featuredImage}
                  alt="Preview"
                  className="max-w-full h-48 object-cover rounded-lg border border-gray-300"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>

          {/* Publish Toggle */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isPublished"
              name="isPublished"
              checked={formData.isPublished}
              onChange={handleChange}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="isPublished" className="ml-2 block text-sm text-gray-700">
              Publish immediately
            </label>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end gap-4 pt-6 border-t">
            <Link
              to="/blogs"
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading
                ? (isEditMode ? 'Updating...' : 'Creating...')
                : (isEditMode ? 'Update Post' : 'Create Post')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BlogCreatePage;

