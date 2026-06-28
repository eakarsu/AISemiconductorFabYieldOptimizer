import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { FiCpu, FiPlay, FiRefreshCw } from 'react-icons/fi';
import api from '../services/api';
import AIResultDisplay from './AIResultDisplay';
import AIPresetButtons from './AIPresetButtons';
import Navbar from './Navbar';

function CustomAiFeatureWorkbench({ title, endpoint, description, presets }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    if (!input.trim()) {
      toast.error('Enter context or choose a preset first');
      return;
    }

    setLoading(true);
    setOutput(null);
    try {
      const res = await api.post(endpoint, { input });
      setOutput(res.data.result || res.data);
      toast.success(`${title} completed`);
    } catch (err) {
      const apiError = err.response?.data?.error;
      const apiDetails = err.response?.data?.details;
      setOutput({
        status: 'Request failed',
        message: typeof apiError === 'string' ? apiError : 'Custom AI feature failed',
        details: apiDetails || err.message,
      });
      toast.error(typeof apiError === 'string' ? apiError : 'Custom AI feature failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <Navbar title={title} />
      <div className="page-content">
        <div className="custom-ai-header">
          <div>
            <div className="custom-ai-eyebrow"><FiCpu size={14} /> Custom AI Feature</div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <button className="btn btn-ghost" onClick={() => { setInput(''); setOutput(null); }}>
            <FiRefreshCw size={14} /> Clear
          </button>
        </div>

        <div className="custom-ai-workspace">
          <section className="custom-ai-input-panel">
            <h3>Request Context</h3>
            <AIPresetButtons presets={presets} onApply={(values) => setInput(values.input)} />
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste fab context, lot/tool details, process parameters, recent alerts, or decision constraints..."
              className="custom-ai-textarea"
            />
            <div className="custom-ai-actions">
              <button className="btn btn-ai" onClick={run} disabled={loading}>
                <FiPlay size={14} /> {loading ? 'Running...' : `Run ${title}`}
              </button>
            </div>
          </section>

          <section className="custom-ai-result-panel">
            <AIResultDisplay result={output} loading={loading} title={`${title} Report`} />
            {!loading && !output && (
              <div className="custom-ai-empty">
                <FiCpu size={28} />
                <span>Choose a preset or enter context, then run the analysis.</span>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default CustomAiFeatureWorkbench;
