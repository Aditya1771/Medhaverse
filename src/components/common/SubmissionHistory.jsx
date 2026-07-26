import { useState, useEffect } from 'react';
import axiosClient from '../../utils/axiosClient';
import { useSelector } from 'react-redux';

const SubmissionHistory = ({ problemId }) => {
  const [submissions, setSubmissions] = useState([]); // Initialized as array
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  const auth = useSelector((state) => state.auth);
  const user = auth?.user;

  useEffect(() => {
    const fetchSubmissions = async () => {
      if (!problemId) return;
      try {
        setLoading(true);
        const response = await axiosClient.get(`/problem/submittedProblem/${problemId}`);
        
        // --- FIX STARTS HERE ---
        // We check exactly what the API returned. 
        // If response.data is the array, use it. 
        // If response.data is an object containing the array, extract it.
        const result = response.data;
        
        if (Array.isArray(result)) {
          setSubmissions(result);
        } else if (result && Array.isArray(result.submissions)) {
          setSubmissions(result.submissions);
        } else if (result && Array.isArray(result.data)) {
          setSubmissions(result.data);
        } else {
          // If we get here, the API returned something unexpected
          console.warn("API did not return an array. Received:", result);
          setSubmissions([]); 
        }
        // --- FIX ENDS HERE ---

        setError(null);
      } catch (err) {
        setError('Failed to fetch submission history');
        console.error("Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSubmissions();
  }, [problemId]);

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return 'badge-success';
      case 'wrong': case 'wrong answer': return 'badge-error';
      case 'error': case 'runtime error': return 'badge-warning';
      case 'pending': return 'badge-info';
      default: return 'badge-neutral';
    }
  };

  const formatMemory = (memory) => {
    if (!memory) return '0 kB';
    if (memory < 1024) return `${memory} kB`;
    return `${(memory / 1024).toFixed(2)} MB`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error shadow-lg my-4">
        <div>
          <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  // Defensive check: Ensure we are working with an array before rendering
  const safeSubmissions = Array.isArray(submissions) ? submissions : [];

  return (
    <div className="container mx-auto p-4">
      <h2 className="text-2xl font-bold mb-6 text-center">Submission History</h2>
      
      {safeSubmissions.length === 0 ? (
        <div className="alert alert-info shadow-lg">
          <div className="flex gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>No submissions found for this problem</span>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead>
              <tr>
                <th>#</th>
                <th>Language</th>
                <th>Status</th>
                <th>Runtime</th>
                <th>Memory</th>
                <th>Test Cases</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeSubmissions.map((sub, index) => (
                <tr key={sub._id || index}>
                  <td>{index + 1}</td>
                  <td className="font-mono">{sub.language}</td>
                  <td>
                    <span className={`badge ${getStatusColor(sub.status)}`}>
                      {sub.status?.charAt(0).toUpperCase() + sub.status?.slice(1)}
                    </span>
                  </td>
                  <td className="font-mono">{sub.runtime}s</td>
                  <td className="font-mono">{formatMemory(sub.memory)}</td>
                  <td className="font-mono">
                    {sub.testCasesPassed !== undefined ? `${sub.testCasesPassed}/${sub.testCasesTotal}` : 'N/A'}
                  </td>
                  <td>{formatDate(sub.createdAt)}</td>
                  <td>
                    <button 
                      className="btn btn-sm btn-outline"
                      onClick={() => setSelectedSubmission(sub)}
                    >
                      Code
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Code View Modal */}
      {selectedSubmission && (
        <div className="modal modal-open">
          <div className="modal-box w-11/12 max-w-5xl">
            <h3 className="font-bold text-lg mb-4">
              Submission Details: {selectedSubmission.language}
            </h3>
            
            <div className="mb-4">
              <div className="flex flex-wrap gap-2 mb-2">
                <span className={`badge ${getStatusColor(selectedSubmission.status)}`}>
                  {selectedSubmission.status}
                </span>
                <span className="badge badge-outline">
                  Runtime: {selectedSubmission.runtime}s
                </span>
                <span className="badge badge-outline">
                  Memory: {formatMemory(selectedSubmission.memory)}
                </span>
                <span className="badge badge-outline">
                  Passed: {selectedSubmission.testCasesPassed}/{selectedSubmission.testCasesTotal}
                </span>
              </div>
              
              {selectedSubmission.errorMessage && (
                <div className="alert alert-error mt-2">
                  <span>{selectedSubmission.errorMessage}</span>
                </div>
              )}
            </div>
            
            <pre className="p-4 bg-gray-900 text-gray-100 rounded overflow-x-auto">
              <code>{selectedSubmission.code}</code>
            </pre>
            
            <div className="modal-action">
              <button 
                className="btn"
                onClick={() => setSelectedSubmission(null)}
              >
                Close
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setSelectedSubmission(null)}></div>
        </div>
      )}
    </div>
  );
};

export default SubmissionHistory;