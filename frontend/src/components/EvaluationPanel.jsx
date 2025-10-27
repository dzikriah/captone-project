/**
 * EvaluationPanel.jsx
 * 
 * Component untuk menampilkan hasil evaluasi RAG responses:
 * - Faithfulness scores
 * - Relevance metrics
 * - Coverage analysis
 * - Charts dengan Recharts
 * - Pagination untuk evaluations list
 */

import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';

const EvaluationPanel = () => {
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionSummary, setSessionSummary] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchEvaluations();
  }, [currentPage]);

  useEffect(() => {
    if (selectedSession) {
      fetchSessionSummary(selectedSession);
    }
  }, [selectedSession]);

  const fetchEvaluations = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/evaluations?page=${currentPage}&limit=20`);
      const data = await response.json();

      if (data.success) {
        setEvaluations(data.evaluations);
        setHasMore(data.hasMore);
      }
    } catch (error) {
      console.error('Error fetching evaluations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionSummary = async (sessionId) => {
    try {
      const response = await fetch(`/api/chat/evaluation/${sessionId}`);
      const data = await response.json();

      if (data.success) {
        setSessionSummary(data.summary);
      }
    } catch (error) {
      console.error('Error fetching session summary:', error);
    }
  };

  const getGradeColor = (grade) => {
    const colors = {
      'Excellent': 'bg-green-100 text-green-800',
      'Good': 'bg-blue-100 text-blue-800',
      'Fair': 'bg-yellow-100 text-yellow-800',
      'Poor': 'bg-red-100 text-red-800'
    };
    return colors[grade] || 'bg-gray-100 text-gray-800';
  };

  const getScoreColor = (score) => {
    if (score >= 0.8) return '#10b981'; // green
    if (score >= 0.6) return '#3b82f6'; // blue
    if (score >= 0.4) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  // Prepare chart data
  const prepareChartData = () => {
    if (!evaluations || evaluations.length === 0) return [];

    return evaluations.slice(0, 10).reverse().map((eval, idx) => ({
      name: `#${idx + 1}`,
      faithfulness: (eval.metrics?.faithfulness?.faithfulness_score || 0) * 100,
      relevance: (eval.metrics?.relevance?.relevance_score || 0) * 100,
      coverage: (eval.metrics?.coverage?.coverage_score || 0) * 100,
      overall: (eval.metrics?.overall_score || 0) * 100
    }));
  };

  // Grade distribution data
  const getGradeDistribution = () => {
    const distribution = { Excellent: 0, Good: 0, Fair: 0, Poor: 0 };
    
    evaluations.forEach(eval => {
      const grade = eval.grade || 'Poor';
      distribution[grade]++;
    });

    return Object.entries(distribution).map(([name, value]) => ({
      name,
      value,
      percentage: evaluations.length > 0 ? (value / evaluations.length * 100).toFixed(1) : 0
    }));
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

  if (loading && evaluations.length === 0) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Score Trends */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Score Trends (Last 10 Evaluations)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={prepareChartData()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="overall" stroke="#8b5cf6" strokeWidth={2} name="Overall" />
              <Line type="monotone" dataKey="faithfulness" stroke="#10b981" strokeWidth={2} name="Faithfulness" />
              <Line type="monotone" dataKey="relevance" stroke="#3b82f6" strokeWidth={2} name="Relevance" />
              <Line type="monotone" dataKey="coverage" stroke="#f59e0b" strokeWidth={2} name="Coverage" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Grade Distribution */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Grade Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={getGradeDistribution()}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percentage }) => `${name}: ${percentage}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {getGradeDistribution().map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Session Summary (if selected) */}
      {sessionSummary && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">
              Session Summary: {selectedSession}
            </h3>
            <button
              onClick={() => {
                setSelectedSession(null);
                setSessionSummary(null);
              }}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-sm text-gray-500">Total Evaluations</p>
              <p className="text-2xl font-bold">{sessionSummary.totalEvaluations}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">Avg Faithfulness</p>
              <p className="text-2xl font-bold">
                {(sessionSummary.averageScores?.faithfulness * 100).toFixed(0)}%
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">Avg Relevance</p>
              <p className="text-2xl font-bold">
                {(sessionSummary.averageScores?.relevance * 100).toFixed(0)}%
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">Overall Grade</p>
              <p className={`text-xl font-bold px-3 py-1 rounded-full inline-block ${getGradeColor(sessionSummary.grade)}`}>
                {sessionSummary.grade}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Evaluations List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Recent Evaluations</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Session
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Question
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Overall Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Grade
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {evaluations.map((evaluation) => (
                <tr key={evaluation.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(evaluation.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                    {evaluation.sessionId?.substring(0, 8)}...
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {evaluation.question}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                        <div
                          className="h-2 rounded-full"
                          style={{
                            width: `${(evaluation.metrics?.overall_score || 0) * 100}%`,
                            backgroundColor: getScoreColor(evaluation.metrics?.overall_score || 0)
                          }}
                        />
                      </div>
                      <span className="text-sm font-medium">
                        {((evaluation.metrics?.overall_score || 0) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getGradeColor(evaluation.grade)}`}>
                      {evaluation.grade}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => setSelectedSession(evaluation.sessionId)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-between items-center">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-700">
            Page {currentPage}
          </span>
          <button
            onClick={() => setCurrentPage(p => p + 1)}
            disabled={!hasMore}
            className="px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default EvaluationPanel;
