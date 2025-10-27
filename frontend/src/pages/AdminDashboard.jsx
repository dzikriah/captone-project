/**
 * AdminDashboard.jsx
 * 
 * Main admin dashboard page dengan tabs untuk:
 * - Evaluation monitoring
 * - Session summaries
 * - Knowledge base management
 * 
 * Menggunakan Tailwind CSS dan React hooks untuk state management
 */

import React, { useState, useEffect } from 'react';
import EvaluationPanel from '../components/EvaluationPanel';
import SummaryCard from '../components/SummaryCard';
import KBManager from '../components/KBManager';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('evaluations');
  const [stats, setStats] = useState({
    totalSessions: 0,
    avgEvaluationScore: 0,
    totalSummaries: 0,
    totalDocuments: 0
  });
  const [loading, setLoading] = useState(true);

  // Fetch dashboard statistics
  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      
      // Fetch stats dari berbagai endpoints
      const [evaluationsRes, summariesRes, kbRes] = await Promise.all([
        fetch('/api/admin/evaluations/stats').then(r => r.json()),
        fetch('/api/admin/summaries/stats').then(r => r.json()),
        fetch('/api/admin/kb/stats').then(r => r.json())
      ]);

      setStats({
        totalSessions: evaluationsRes.totalSessions || 0,
        avgEvaluationScore: evaluationsRes.avgScore || 0,
        totalSummaries: summariesRes.totalSummaries || 0,
        totalDocuments: kbRes.totalDocuments || 0
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'evaluations', label: 'Evaluations', icon: '📊' },
    { id: 'summaries', label: 'Summaries', icon: '📝' },
    { id: 'knowledge', label: 'Knowledge Base', icon: '📚' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Admin Dashboard
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Monitor and manage your RAG system
              </p>
            </div>
            <button
              onClick={fetchDashboardStats}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              🔄 Refresh
            </button>
          </div>

          {/* Stats Cards */}
          {!loading && (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 overflow-hidden rounded-lg shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-3xl">💬</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-600 truncate">
                          Total Sessions
                        </dt>
                        <dd className="text-2xl font-semibold text-gray-900">
                          {stats.totalSessions}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-green-100 overflow-hidden rounded-lg shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-3xl">⭐</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-600 truncate">
                          Avg Evaluation Score
                        </dt>
                        <dd className="text-2xl font-semibold text-gray-900">
                          {(stats.avgEvaluationScore * 100).toFixed(0)}%
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 overflow-hidden rounded-lg shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-3xl">📄</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-600 truncate">
                          Total Summaries
                        </dt>
                        <dd className="text-2xl font-semibold text-gray-900">
                          {stats.totalSummaries}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 overflow-hidden rounded-lg shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-3xl">📚</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-600 truncate">
                          KB Documents
                        </dt>
                        <dd className="text-2xl font-semibold text-gray-900">
                          {stats.totalDocuments}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8" aria-label="Tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  ${activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                  whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2
                `}
              >
                <span className="text-xl">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="mt-8 pb-12">
          {activeTab === 'evaluations' && <EvaluationPanel />}
          {activeTab === 'summaries' && <SummaryCard />}
          {activeTab === 'knowledge' && <KBManager />}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
