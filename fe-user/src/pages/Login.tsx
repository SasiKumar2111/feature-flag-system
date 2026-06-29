import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../client/apiClient';
import { decodeToken } from '../client/auth';
import './Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await apiClient.post('/auth/login', { email, password });
      const { token } = res.data;
      const decoded = decodeToken(token);

      if (decoded?.role !== 'end_user' && decoded?.role !== 'org_admin') {
        setError('Access denied. This portal is for End Users and Org Admins.');
        return;
      }

      localStorage.setItem('token', token);
      navigate('/feature-check');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h2>End User Login</h2>
        <p>Feature Flag System</p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {error && <div className="error">{error}</div>}
          <button type="submit" disabled={isLoading}>{isLoading ? 'Logging in...' : 'Login'}</button>
        </form>
        <div className="links"><Link to="/signup">Don't have an account? Sign up</Link></div>
      </div>
    </div>
  );
}

export default Login;
