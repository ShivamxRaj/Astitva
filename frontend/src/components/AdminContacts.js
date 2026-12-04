import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import {
  EnvelopeIcon,
  PhoneIcon,
  TagIcon,
  TrashIcon,
  ArrowPathIcon,
  ClockIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';

const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

const AdminContacts = () => {
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'general' | 'report' | 'feedback' | 'emergency'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchMessages = async () => {
    setLoading(true);
    setError('');
    try {
      let query = supabase.from('contacts').select('*').order('created_at', { ascending: false });
      if (filter !== 'all') {
        query = query.eq('category', filter);
      }

      const { data, error: err } = await query;
      if (err) throw err;
      setMessages(data || []);
    } catch (err) {
      console.error('Supabase fetch error:', err);
      // Fallback fetch from live cloud backend server
      try {
        const apiUrl = window.location.hostname === 'localhost'
          ? 'http://localhost:5001'
          : (process.env.REACT_APP_API_URL || 'https://avaykta-backend.onrender.com');
        const res = await fetch(`${apiUrl}/api/contact/all`);
        if (res.ok) {
          const data = await res.json();
          let filteredData = data;
          if (filter !== 'all') {
            filteredData = data.filter(m => m.category === filter);
          }
          setMessages(filteredData || []);
          setError('');
          return;
        }
      } catch (fallbackErr) {
        console.error('Fallback fetch error:', fallbackErr);
      }
      setError('Failed to load messages. Please verify your Supabase keys on Vercel, or execute this command in your Supabase SQL Editor: alter table contacts disable row level security;');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMessages(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const deleteMessage = async (id) => {
    if (!window.confirm('Are you sure you want to delete this message?')) return;
    try {
      const { error: err } = await supabase.from('contacts').delete().eq('id', id);
      if (err) throw err;
      
      setMessages(prev => prev.filter(m => m.id !== id));
      showToast('Message deleted successfully');
    } catch (err) {
      console.error('Delete error:', err);
      setError('Error deleting message. Please disable RLS on contacts table in Supabase.');
      
      // Fallback delete
      try {
        const apiUrl = window.location.hostname === 'localhost'
          ? 'http://localhost:5001'
          : (process.env.REACT_APP_API_URL || 'https://avaykta-backend.onrender.com');
        await fetch(`${apiUrl}/api/contact/${id}`, { method: 'DELETE' });
        setMessages(prev => prev.filter(m => m.id !== id));
      } catch (e) {}
    }
  };

  const stats = {
    total: messages.length,
    emergency: messages.filter(m => m.category === 'emergency').length,
    reports: messages.filter(m => m.category === 'report').length,
  };

  const FILTERS = [
    { key: 'all',       label: 'All Messages' },
    { key: 'emergency', label: 'Emergency' },
    { key: 'report',    label: 'Report Issue' },
    { key: 'general',   label: 'General' },
    { key: 'feedback',  label: 'Feedback' },
  ];

  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'emergency':
        return { bg: '#FEE2E2', text: '#991B1B', label: 'EMERGENCY' };
      case 'report':
        return { bg: '#FEF3C7', text: '#92400E', label: 'REPORT ISSUE' };
      case 'feedback':
        return { bg: '#D1FAE5', text: '#065F46', label: 'FEEDBACK' };
      default:
        return { bg: '#DBEAFE', text: '#1E40AF', label: 'GENERAL' };
    }
  };

  return (
    <div className="min-h-screen py-8" style={{ backgroundColor: '#F0F4F8' }}>
      <div className="max-w-6xl mx-auto px-4">

        {/* Navigation between Admin Pages */}
        <div className="flex items-center justify-center mb-6 gap-3 flex-wrap">
          <div className="bg-white p-1 rounded-xl flex flex-wrap sm:flex-nowrap justify-center gap-1 border border-slate-200 shadow-sm max-w-full">
            <button 
              onClick={() => navigate('/admin/cases')}
              className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-lg font-bold text-xs sm:text-sm text-slate-600 hover:bg-slate-100 hover:text-[#1B3A6B] transition-all"
            >
              Cases / Reports
            </button>
            <button 
              onClick={() => navigate('/admin/ratings')}
              className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-lg font-bold text-xs sm:text-sm text-slate-600 hover:bg-slate-100 hover:text-[#1B3A6B] transition-all"
            >
              Feedback / Ratings
            </button>
            <button 
              onClick={() => navigate('/admin/contacts')}
              className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-lg font-bold text-xs sm:text-sm bg-[#1B3A6B] text-white shadow-sm"
            >
              Contact Messages
            </button>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
            aria-label="Logout"
          >
            <ArrowRightOnRectangleIcon style={{ width: '1rem', height: '1rem' }} aria-hidden="true" />
            Logout
          </button>
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-merriweather font-bold mb-2" style={{ color: '#1B3A6B' }}>
            Admin — Contact Messages
          </h1>
          <p className="text-slate-600 text-sm">Review incoming queries, issue reports, and emergency messages from users.</p>
        </div>

        {/* Toast */}
        {toast && (
          <div className="fixed top-4 right-4 z-50 px-5 py-3 rounded-xl text-white font-semibold shadow-2xl animate-fade-in"
            style={{ background: '#1B3A6B', border: '1px solid rgba(255,255,255,0.2)' }}>
            {toast}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="max-w-2xl mx-auto mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm text-center">
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
          {[
            { label: 'Total Messages', value: stats.total,     color: '#2E7D9C' },
            { label: 'Emergency',      value: stats.emergency, color: '#C0392B' },
            { label: 'Issue Reports',  value: stats.reports,   color: '#D97706' },
          ].map(s => (
            <div key={s.label} className="bg-white border border-slate-200/80 shadow-sm rounded-2xl p-5 text-center">
              <div className="text-3xl font-bold mb-1" style={{ color: s.color }}>{s.value}</div>
              <div className="text-xs font-medium text-slate-500">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {FILTERS.map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className="px-4 py-2 rounded-full text-sm font-semibold transition-all shadow-sm"
              style={{
                background: filter === f.key ? '#1B3A6B' : '#FFFFFF',
                color:      filter === f.key ? '#FFFFFF' : '#4A5568',
                border:     filter === f.key ? '1px solid #1B3A6B' : '1px solid #CBD5E1',
              }}>
              {f.label}
            </button>
          ))}
          <button onClick={fetchMessages}
            className="ml-auto px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1.5 transition-all bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 shadow-sm">
            <ArrowPathIcon style={{ width: '0.9rem', height: '0.9rem' }} aria-hidden="true" />
            Refresh
          </button>
        </div>

        {/* List */}
        {loading ? (
          <div className="text-center py-16">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-[#1B3A6B] rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-600 text-sm font-medium">Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-slate-200 shadow-sm">
              <ClockIcon style={{ width: '1rem', height: '1rem', color: '#2E7D9C' }} aria-hidden="true" />
              <span className="text-slate-600 text-sm">No messages found for category: {filter}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map(m => {
              const badge = getCategoryBadge(m.category);
              return (
                <div key={m.id} className="bg-white border border-slate-200/80 shadow-sm hover:shadow-md rounded-2xl p-6 transition-all">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    
                    {/* Message Details */}
                    <div className="flex-1 min-w-0 break-words overflow-hidden">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-bold text-lg truncate max-w-full" style={{ color: '#1B3A6B' }}>{m.name}</h3>
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold tracking-wider shrink-0"
                          style={{ background: badge.bg, color: badge.text }}>
                          {badge.label}
                        </span>
                        <span className="text-xs text-slate-500 ml-auto flex items-center gap-1 shrink-0">
                          <ClockIcon style={{ width: '0.8rem', height: '0.8rem' }} />
                          {formatDate(m.created_at)}
                        </span>
                      </div>

                      {/* Contact specific links */}
                      <div className="flex flex-wrap gap-3 text-xs font-medium mb-3 pt-2 border-t border-slate-100 overflow-hidden text-slate-600">
                        <a href={`mailto:${m.email}`} className="flex items-center gap-1 hover:underline text-[#2E7D9C] truncate max-w-full">
                          <EnvelopeIcon style={{ width: '0.85rem', height: '0.85rem', flexShrink: 0 }} />
                          <span className="truncate">{m.email}</span>
                        </a>
                        <a href={`tel:${m.mobile}`} className="flex items-center gap-1 hover:underline text-emerald-700 truncate max-w-full">
                          <PhoneIcon style={{ width: '0.85rem', height: '0.85rem', flexShrink: 0 }} />
                          <span className="truncate">{m.mobile}</span>
                        </a>
                      </div>

                      <blockquote className="text-slate-700 text-sm leading-relaxed italic border-l-2 pl-3 bg-slate-50 p-3 rounded-r-lg break-words"
                        style={{ borderColor: '#2E7D9C' }}>
                        "{m.message}"
                      </blockquote>
                    </div>

                    {/* Delete Action */}
                    <button onClick={() => deleteMessage(m.id)}
                      className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl font-bold text-xs transition-all transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-red-500/30 w-full lg:w-auto mt-2 lg:mt-0 shrink-0 self-end lg:self-center"
                      style={{ background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', color: '#FFFFFF' }}
                      aria-label="Delete message">
                      <TrashIcon style={{ width: '1rem', height: '1rem' }} />
                      Delete
                    </button>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminContacts;
