import api from './authService';
import { ApiResponse, Blog, BlogFilters } from '../types';

export const blogService = {
  // Get all blog posts
  getAll: async (filters?: BlogFilters): Promise<ApiResponse<{ blogs: Blog[]; pagination: any }>> => {
    try {
      const params = new URLSearchParams();
      if (filters?.category) params.append('category', filters.category);
      if (filters?.author) params.append('author', filters.author);
      if (filters?.search) params.append('search', filters.search);
      if (filters?.tags) params.append('tags', filters.tags);
      if (filters?.published) params.append('published', filters.published);
      if (filters?.page) params.append('page', filters.page.toString());
      if (filters?.limit) params.append('limit', filters.limit.toString());
      if (filters?.sort) params.append('sort', filters.sort);

      const response = await api.get(`/blogs?${params.toString()}`);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to fetch blogs');
      throw new Error(msg);
    }
  },

  // Get a single blog post by ID
  getById: async (id: string): Promise<ApiResponse<{ blog: Blog }>> => {
    try {
      const response = await api.get(`/blogs/${id}`);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to fetch blog');
      throw new Error(msg);
    }
  },

  // Get trending blog posts
  getTrending: async (limit: number = 5): Promise<ApiResponse<{ blogs: Blog[] }>> => {
    try {
      const response = await api.get(`/blogs/trending?limit=${limit}`);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to fetch trending blogs');
      throw new Error(msg);
    }
  },

  // Create a new blog post (doctors only)
  create: async (blogData: {
    title: string;
    content: string;
    summary?: string;
    category: string;
    tags?: string[];
    featuredImage?: string;
    isPublished?: boolean;
  }): Promise<ApiResponse<{ blog: Blog }>> => {
    try {
      const response = await api.post('/blogs', blogData);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to create blog');
      throw new Error(msg);
    }
  },

  // Update a blog post
  update: async (id: string, blogData: Partial<{
    title: string;
    content: string;
    summary: string;
    category: string;
    tags: string[];
    featuredImage: string;
    isPublished: boolean;
  }>): Promise<ApiResponse<{ blog: Blog }>> => {
    try {
      const response = await api.put(`/blogs/${id}`, blogData);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to update blog');
      throw new Error(msg);
    }
  },

  // Delete a blog post
  delete: async (id: string): Promise<ApiResponse<null>> => {
    try {
      const response = await api.delete(`/blogs/${id}`);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to delete blog');
      throw new Error(msg);
    }
  },

  // Like/Unlike a blog post
  toggleLike: async (id: string): Promise<ApiResponse<{ liked: boolean; likeCount: number }>> => {
    try {
      const response = await api.post(`/blogs/${id}/like`);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to toggle like');
      throw new Error(msg);
    }
  },

  // Add a comment to a blog post
  addComment: async (id: string, comment: string): Promise<ApiResponse<{ comment: any }>> => {
    try {
      const response = await api.post(`/blogs/${id}/comments`, { comment });
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to add comment');
      throw new Error(msg);
    }
  },

  // Delete a comment
  deleteComment: async (blogId: string, commentId: string): Promise<ApiResponse<null>> => {
    try {
      const response = await api.delete(`/blogs/${blogId}/comments/${commentId}`);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to delete comment');
      throw new Error(msg);
    }
  }
};


