import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiActivity,
  FiBookOpen,
  FiCheckCircle,
  FiCpu,
  FiGrid,
  FiSearch,
  FiSliders,
  FiTrendingUp,
} from 'react-icons/fi';
import Navbar from '../components/Navbar';

const scenarios = [
  {
    id: 'baseline',
    label: 'Healthy lot',
    totalDies: 120,
    badDies: 6,
    wafersStarted: 25,
    wafersCompleted: 25,
    note: 'Stable process window with low random defects.',
  },
  {
    id: 'edge-ring',
    label: 'Edge-ring particles',
    totalDies: 120,
    badDies: 19,
    wafersStarted: 25,
    wafersCompleted: 24,
    note: 'Defects cluster near the wafer edge, often pointing to chamber edge hardware or handling.',
  },
  {
    id: 'litho-drift',
    label: 'Lithography drift',
    totalDies: 120,
    badDies: 31,
    wafersStarted: 25,
    wafersCompleted: 23,
    note: 'Focus or overlay drift can create repeated pattern failures across related fields.',
  },
  {
    id: 'excursion',
    label: 'Critical excursion',
    totalDies: 120,
    badDies: 48,
    wafersStarted: 25,
    wafersCompleted: 21,
    note: 'A major tool or process excursion causes high scrap risk and needs containment.',
  },
];

const learningPaths = [
  {
    title: 'Yield Basics',
    icon: FiTrendingUp,
    summary: 'Understand die yield, wafer completion, final test fallout, and why small defect changes matter.',
    bullets: ['Good dies divided by total possible dies', 'Wafer completion tracks started vs finished wafers', 'Yield loss turns directly into fewer sellable chips'],
    route: '/yield-predictions',
  },
  {
    title: 'Wafer Map Reading',
    icon: FiGrid,
    summary: 'Learn to separate random defects from spatial patterns such as edge rings, scratches, and center clusters.',
    bullets: ['Pattern location hints at tool or handling origin', 'Cluster shape matters as much as count', 'Map patterns feed defect recognition AI'],
    route: '/defect-patterns',
  },
  {
    title: 'Process Window',
    icon: FiSliders,
    summary: 'See how recipe settings, equipment drift, and metrology limits affect good die output.',
    bullets: ['Every recipe has qualified ranges', 'Moving outside the window increases defect risk', 'Optimization should protect throughput and quality'],
    route: '/process-parameters',
  },
  {
    title: 'Root Cause Workflow',
    icon: FiSearch,
    summary: 'Connect a yield drop to suspect tools, process steps, evidence, containment, and owner actions.',
    bullets: ['Start with lot and failure mode', 'Compare defects, SPC alerts, equipment events, and recipes', 'Close with containment and verification'],
    route: '/root-cause-analysis',
  },
];

const glossary = [
  ['Wafer', 'A round silicon substrate that carries many repeated chip patterns through fabrication.'],
  ['Die', 'One individual chip pattern on a wafer. A good die can become a sellable chip after packaging and test.'],
  ['Yield', 'The percentage of usable output. Die yield is good dies divided by total dies.'],
  ['Defect Density', 'How many defects appear per area. Higher defect density usually reduces yield.'],
  ['Excursion', 'A process or tool condition outside expected limits that may damage yield.'],
  ['SPC', 'Statistical process control. It catches process drift before it becomes a major yield loss.'],
];

const quizCards = [
  {
    question: 'If a wafer has 120 dies and 108 pass inspection, what is die yield?',
    answer: '90%. Divide 108 good dies by 120 total dies.',
  },
  {
    question: 'Why is an edge-ring defect pattern different from random particles?',
    answer: 'It points to a spatial root cause, often chamber edge hardware, cleaning, handling, or edge exclusion behavior.',
  },
  {
    question: 'Why should optimization avoid only chasing the highest yield number?',
    answer: 'A recipe can improve yield but hurt throughput, tool life, cost, or approval risk. Production decisions need tradeoffs.',
  },
];

function clampNumber(value, fallback, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function WaferMap({ totalDies, badDies, scenarioId }) {
  const dies = useMemo(() => {
    const total = clampNumber(totalDies, 120, 20, 240);
    const bad = clampNumber(badDies, 0, 0, total);
    const cols = 12;
    const rows = Math.ceil(total / cols);
    const center = { x: (cols - 1) / 2, y: (rows - 1) / 2 };
    const cells = Array.from({ length: total }, (_, index) => {
      const x = index % cols;
      const y = Math.floor(index / cols);
      const distance = Math.hypot(x - center.x, y - center.y);
      return { index, x, y, distance, state: 'good' };
    });

    const sorted = [...cells].sort((a, b) => {
      if (scenarioId === 'edge-ring') return b.distance - a.distance;
      if (scenarioId === 'litho-drift') return Math.abs(a.x - 6) - Math.abs(b.x - 6) || a.y - b.y;
      if (scenarioId === 'excursion') return ((a.index * 17) % 29) - ((b.index * 17) % 29);
      return ((a.index * 7) % 31) - ((b.index * 7) % 31);
    });

    sorted.slice(0, bad).forEach((cell) => {
      cells[cell.index] = { ...cell, state: 'bad' };
    });

    return cells;
  }, [badDies, scenarioId, totalDies]);

  return (
    <div className="learning-wafer" aria-label="Wafer die map">
      {dies.map((die) => (
        <span
          key={die.index}
          className={`learning-die ${die.state}`}
          title={`Die ${die.index + 1}: ${die.state === 'good' ? 'good' : 'defective'}`}
        />
      ))}
    </div>
  );
}

function YieldLearningCenterPage() {
  const navigate = useNavigate();
  const [scenario, setScenario] = useState(scenarios[0]);
  const [revealed, setRevealed] = useState({});
  const [form, setForm] = useState({
    totalDies: scenarios[0].totalDies,
    badDies: scenarios[0].badDies,
    wafersStarted: scenarios[0].wafersStarted,
    wafersCompleted: scenarios[0].wafersCompleted,
  });

  const totalDies = clampNumber(form.totalDies, 120, 1, 500);
  const badDies = clampNumber(form.badDies, 0, 0, totalDies);
  const goodDies = totalDies - badDies;
  const wafersStarted = clampNumber(form.wafersStarted, 25, 1, 500);
  const wafersCompleted = clampNumber(form.wafersCompleted, 25, 0, wafersStarted);
  const dieYield = (goodDies / totalDies) * 100;
  const waferCompletion = (wafersCompleted / wafersStarted) * 100;
  const combinedOutput = (dieYield / 100) * (waferCompletion / 100) * 100;

  function applyScenario(nextScenario) {
    setScenario(nextScenario);
    setForm({
      totalDies: nextScenario.totalDies,
      badDies: nextScenario.badDies,
      wafersStarted: nextScenario.wafersStarted,
      wafersCompleted: nextScenario.wafersCompleted,
    });
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="page">
      <Navbar title="Yield Learning Center" />
      <div className="page-content">
        <div className="learning-hero">
          <div>
            <div className="learning-eyebrow"><FiBookOpen size={15} /> Teaching Platform</div>
            <h2>Understand semiconductor fab yield with live examples</h2>
            <p>
              Yield means how many good chips or wafers the factory produces compared with the total it starts.
              This page turns that idea into a wafer map, calculator, scenarios, glossary, and guided routes into the operations app.
            </p>
          </div>
          <div className="learning-hero-metrics">
            <div><span>{dieYield.toFixed(1)}%</span><small>Die yield</small></div>
            <div><span>{waferCompletion.toFixed(1)}%</span><small>Wafer completion</small></div>
            <div><span>{combinedOutput.toFixed(1)}%</span><small>Effective output</small></div>
          </div>
        </div>

        <div className="learning-layout">
          <section className="learning-panel">
            <div className="learning-panel-title">
              <div>
                <h3>Good Chips vs Total Chips</h3>
                <p>Green dies are good. Red dies are defective or scrapped.</p>
              </div>
              <span className="badge badge-info">{scenario.label}</span>
            </div>

            <WaferMap totalDies={totalDies} badDies={badDies} scenarioId={scenario.id} />

            <div className="learning-legend">
              <span><i className="legend-good" /> Good die: {goodDies}</span>
              <span><i className="legend-bad" /> Bad die: {badDies}</span>
              <span><i className="legend-total" /> Total die: {totalDies}</span>
            </div>

            <div className="learning-form-grid">
              <label>
                Total dies
                <input type="number" min="1" max="500" value={form.totalDies} onChange={(e) => updateField('totalDies', e.target.value)} />
              </label>
              <label>
                Bad dies
                <input type="number" min="0" max={totalDies} value={form.badDies} onChange={(e) => updateField('badDies', e.target.value)} />
              </label>
              <label>
                Wafers started
                <input type="number" min="1" value={form.wafersStarted} onChange={(e) => updateField('wafersStarted', e.target.value)} />
              </label>
              <label>
                Wafers completed
                <input type="number" min="0" max={wafersStarted} value={form.wafersCompleted} onChange={(e) => updateField('wafersCompleted', e.target.value)} />
              </label>
            </div>
          </section>

          <aside className="learning-panel">
            <h3>Scenario Simulator</h3>
            <p className="learning-muted">Select a case to see how pattern and scrap change the yield story.</p>
            <div className="learning-scenario-list">
              {scenarios.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`learning-scenario ${item.id === scenario.id ? 'active' : ''}`}
                  onClick={() => applyScenario(item)}
                >
                  <strong>{item.label}</strong>
                  <span>{item.note}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>

        <section className="learning-section">
          <div className="learning-section-header">
            <h3>Guided Learning Paths</h3>
            <p>Each path teaches the concept and links directly to the matching production workflow.</p>
          </div>
          <div className="learning-path-grid">
            {learningPaths.map((path) => (
              <article key={path.title} className="learning-path-card">
                <div className="learning-path-icon"><path.icon size={19} /></div>
                <h4>{path.title}</h4>
                <p>{path.summary}</p>
                <ul>
                  {path.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                </ul>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(path.route)}>
                  Open workflow
                </button>
              </article>
            ))}
          </div>
        </section>

        <div className="learning-two-column">
          <section className="learning-panel">
            <div className="learning-panel-title">
              <div>
                <h3>Knowledge Checks</h3>
                <p>Click each question to reveal the answer.</p>
              </div>
              <FiCheckCircle size={20} />
            </div>
            <div className="learning-quiz-list">
              {quizCards.map((card, index) => (
                <button
                  key={card.question}
                  type="button"
                  className="learning-quiz-card"
                  onClick={() => setRevealed((current) => ({ ...current, [index]: !current[index] }))}
                >
                  <strong>{card.question}</strong>
                  {revealed[index] && <span>{card.answer}</span>}
                </button>
              ))}
            </div>
          </section>

          <section className="learning-panel">
            <div className="learning-panel-title">
              <div>
                <h3>Fab Yield Glossary</h3>
                <p>Short definitions for new users and business stakeholders.</p>
              </div>
              <FiCpu size={20} />
            </div>
            <div className="learning-glossary">
              {glossary.map(([term, definition]) => (
                <div key={term}>
                  <strong>{term}</strong>
                  <span>{definition}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="learning-section">
          <div className="learning-section-header">
            <h3>How This Connects To The App</h3>
            <p>Use the learning center to understand the concept, then use production modules to act on it.</p>
          </div>
          <div className="learning-action-row">
            <button type="button" className="btn btn-primary" onClick={() => navigate('/wafer-defects')}><FiGrid size={15} /> Inspect defects</button>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/spc-alerts')}><FiActivity size={15} /> Review SPC alerts</button>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/process-optimization')}><FiSliders size={15} /> Optimize process</button>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/war-room')}><FiSearch size={15} /> Launch war room</button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default YieldLearningCenterPage;
