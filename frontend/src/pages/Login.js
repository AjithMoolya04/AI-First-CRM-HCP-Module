import React, {useState} from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../services/api';
import { loginStart, loginSuccess, loginFail } from '../redux/slices/authSlice';

export default function Login(){
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e){
    e.preventDefault();
    setError(null);
    setLoading(true);
    dispatch(loginStart());
    try {
      const res = await api.post('/auth/login', { email, password });
      const payload = { user: res.data.user, token: res.data.token };
      dispatch(loginSuccess(payload));
      navigate('/');
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Login failed';
      setError(msg);
      dispatch(loginFail(msg));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white to-gray-50 p-6">
      <div className="max-w-md w-full bg-white p-8 rounded-card shadow">
        <h1 className="text-2xl font-semibold mb-2">Sign in to AI-CRM</h1>
        <p className="text-sm text-gray-500 mb-6">Medical representative portal</p>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input required value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 block w-full border p-2 rounded" placeholder="you@company.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input required type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 block w-full border p-2 rounded" placeholder="••••••" />
          </div>
          <div>
            <button className="w-full py-2 px-4 bg-accent text-white rounded" disabled={loading}>{loading ? 'Signing in…' : 'Login'}</button>
          </div>
          {error && (
            <div className="text-sm text-red-600 mt-2">{error}</div>
          )}
        </form>
      </div>
    </div>
  );
}
