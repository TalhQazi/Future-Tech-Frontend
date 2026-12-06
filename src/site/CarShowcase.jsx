import React, { useState, useEffect } from 'react';
import {
  Zap,
  Wind,
  Gauge,
  ShieldCheck,
  Flame,
  Cpu,
  RotateCw,
  Box,
  Eye,
  Layers,
  Palette,
  X
} from 'lucide-react';
import { Car3DCanvas } from './Car3DCanvas.jsx';
import './car-animations.css';

const BUGATTI_LIVERIES = [
  { id: 'french-racing', name: 'French Racing', fullName: 'French Racing Blue & Atlantic Navy', primary: '#0088ff', secondary: '#071838' },
  { id: 'rosso-sang', name: 'Rosso Carbon', fullName: 'Rosso Pur Sang & Nocturne Carbon', primary: '#e11d48', secondary: '#0e131d' },
  { id: 'super-sport', name: 'Jet Orange', fullName: 'Super Sport 300+ Jet Orange & Carbon', primary: '#ea580c', secondary: '#0a0d14' },
  { id: 'sprint-yellow', name: 'Sprint Yellow', fullName: 'Chiron Pur Sport Sprint Yellow', primary: '#eab308', secondary: '#101724' },
  { id: 'glacier-white', name: 'Glacier White', fullName: 'Glacier White & Navy', primary: '#f1f5f9', secondary: '#0a1a36' },
  { id: 'mamba-emerald', name: 'Emerald Carbon', fullName: 'Mamba Emerald & Deep Carbon', primary: '#10b981', secondary: '#0c161c' },
  { id: 'royal-violet', name: 'Obsidian Violet', fullName: 'Ultra Violet & Obsidian', primary: '#7c3aed', secondary: '#090d16' },
  { id: 'spectrum', name: 'Spectrum', fullName: 'Spectrum Shift & Carbon', primary: '#ec4899', secondary: '#0a0d14', spectrum: true }
];

const CHIRON_SPECS = {
  name: 'Bugatti Chiron Pur Sport',
  speedMax: 261,
  rpmMax: 7000,
  downforce: '450 kg @ 217 mph',
  hotspots: [
    { id: 'w16', label: '8.0L Quad-Turbo W16', status: 'Optimal', temp: '96°C', psi: '2.85 Bar' },
    { id: 'brakes-front', label: 'Carbon-Ceramic 420mm Brakes', status: 'Nominal', temp: '340°C', life: '96%' },
    { id: 'trans', label: '7-Speed Dual-Clutch Gearbox', status: '1,600 Nm', latency: '2 ms shift' },
    { id: 'radar', label: 'LiDAR & CAN-FD Telemetry Pod', status: 'CAN-FD 5.0', range: '300 m scan' },
    { id: 'airbrake', label: 'Hydraulic Aero Airbrake', status: '24° attack', downforce: '450 kg' }
  ]
};

const CAMERA_PRESETS = [
  { id: 'three-quarters', label: '3/4 angle' },
  { id: 'side', label: 'Side profile' },
  { id: 'top', label: 'Overhead' },
  { id: 'rear', label: 'Rear' }
];

export const CarShowcase = () => {
  const [activeLiveryIndex, setActiveLiveryIndex] = useState(0);
  const [activeMode, setActiveMode] = useState('showroom');
  const [viewDimension, setViewDimension] = useState('3d');
  const [cameraPreset, setCameraPreset] = useState('three-quarters');
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [isThrottling, setIsThrottling] = useState(false);
  const [speed, setSpeed] = useState(72);
  const [rpm, setRpm] = useState(2600);
  const [boost, setBoost] = useState(1.4);
  const [canFramesCount, setCanFramesCount] = useState(64820);

  const livery = BUGATTI_LIVERIES[activeLiveryIndex];

  useEffect(() => {
    const interval = isThrottling
      ? setInterval(() => {
          setSpeed(prev => Math.min(prev + Math.floor(Math.random() * 8 + 5), CHIRON_SPECS.speedMax));
          setRpm(prev => Math.min(prev + Math.floor(Math.random() * 220 + 150), CHIRON_SPECS.rpmMax));
          setBoost(prev => Math.min(Number((prev + 0.15).toFixed(2)), 2.85));
          setCanFramesCount(c => c + 42);
        }, 70)
      : setInterval(() => {
          setSpeed(prev => Math.max(prev - 3, 65));
          setRpm(prev => Math.max(prev - 110, 2200));
          setBoost(prev => Math.max(Number((prev - 0.09).toFixed(2)), 0.8));
          setCanFramesCount(c => c + 4);
        }, 100);
    return () => clearInterval(interval);
  }, [isThrottling]);

  return (
    <section className="car-showcase-section" id="vehicle-dynamics" aria-labelledby="car-showcase-heading">
      <div className="container">
        <header className="sec-head sec-head--center">
          <p className="eyebrow">Vehicle telemetry</p>
          <h2 id="car-showcase-heading" className="h2">
            Live CAN-FD bus &amp; W16 subsystem inspection
          </h2>
          <p className="sec-head__lead">
            Inspect the chassis in interactive 3D or 2D blueprint view, switch paint configurations,
            and read live bus telemetry from each vehicle subsystem.
          </p>
        </header>

        {/* Livery & View Controls */}
        <div className="car-livery-bar">
          <span className="car-bar-label">
            <Palette size={15} aria-hidden="true" />
            <span>Finish</span>
          </span>
          <div className="car-livery-list">
            {BUGATTI_LIVERIES.map((liv, idx) => (
              <button
                key={liv.id}
                type="button"
                title={liv.fullName}
                aria-pressed={activeLiveryIndex === idx}
                onClick={() => setActiveLiveryIndex(idx)}
                className={`car-livery-btn${activeLiveryIndex === idx ? ' active' : ''}`}
              >
                <span
                  className="car-swatch"
                  style={{
                    background: liv.spectrum
                      ? 'conic-gradient(#e11d48, #eab308, #10b981, #36d6f5, #7c3aed, #e11d48)'
                      : `linear-gradient(135deg, ${liv.primary} 50%, ${liv.secondary} 50%)`
                  }}
                />
                <span>{liv.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="car-controls-bar">
          <div className="car-model-meta">
            <strong>{CHIRON_SPECS.name}</strong>
            <span className="car-model-spec">8.0L Quad-Turbo W16</span>
          </div>

          <div className="car-pills-group" role="tablist" aria-label="Dimension view toggle">
            <button
              type="button"
              role="tab"
              aria-selected={viewDimension === '3d'}
              className={`car-pill-btn ${viewDimension === '3d' ? 'active' : ''}`}
              onClick={() => setViewDimension('3d')}
            >
              <Box size={15} aria-hidden="true" />
              <span>3D WebGL</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewDimension === '2d'}
              className={`car-pill-btn ${viewDimension === '2d' ? 'active' : ''}`}
              onClick={() => setViewDimension('2d')}
            >
              <Layers size={15} aria-hidden="true" />
              <span>2D Blueprint</span>
            </button>
          </div>

          <div className="car-pills-group" role="tablist" aria-label="Visualizer view modes">
            {[
              { id: 'showroom', label: 'Showroom', icon: Eye },
              { id: 'xray', label: 'X-Ray', icon: Zap },
              { id: 'aero', label: 'Aero flow', icon: Wind },
              { id: 'track', label: 'Track load', icon: Gauge }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeMode === id}
                className={`car-pill-btn ${activeMode === id ? 'active' : ''}`}
                onClick={() => setActiveMode(id)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Stage Card */}
        <div className="car-stage-card">
          <div className="car-telemetry-ticker">
            <div className="car-ticker-left">
              <span className="car-badge-live">
                <span className="car-live-dot" aria-hidden="true" />
                CAN-FD 5.0 Mbps
              </span>
              <span className="car-ticker-title">{CHIRON_SPECS.name}</span>
              <span className="car-ticker-sep" aria-hidden="true" />
              <span className="car-ticker-livery">{livery.fullName}</span>
            </div>
            <div className="car-ticker-right">
              {viewDimension === '3d' && (
                <button
                  type="button"
                  onClick={() => setAutoRotate(r => !r)}
                  className={`car-rotate-btn${autoRotate ? ' active' : ''}`}
                >
                  <RotateCw size={13} aria-hidden="true" />
                  <span>{autoRotate ? 'Auto-rotate on' : 'Auto-rotate off'}</span>
                </button>
              )}
              <span>Frames: <strong className="tabular">{canFramesCount.toLocaleString()}</strong></span>
              <span>Bus load: <strong className="tabular">{(speed * 0.38 + 12).toFixed(1)}%</strong></span>
            </div>
          </div>

          <div className="car-visual-viewport">
            {viewDimension === '3d' && (
              <div className="car-viewport-toolbar">
                <span className="car-drag-hint">
                  <Eye size={14} aria-hidden="true" />
                  <span>Drag to orbit 360°</span>
                </span>
                <div className="car-preset-row">
                  {CAMERA_PRESETS.map(preset => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setCameraPreset(preset.id)}
                      className={`car-preset-btn${cameraPreset === preset.id ? ' active' : ''}`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {viewDimension === '3d' ? (
              <div className="car-canvas-wrap">
                <Car3DCanvas
                  carType="chiron"
                  primaryColor={livery.primary}
                  secondaryColor={livery.secondary}
                  spectrum={!!livery.spectrum}
                  mode={activeMode}
                  isThrottling={isThrottling}
                  speed={speed}
                  autoRotate={autoRotate}
                  cameraPreset={cameraPreset}
                />
              </div>
            ) : (
              <div className="car-blueprint-wrap">
                <div className={`car-road-perspective ${activeMode === 'track' || isThrottling ? 'speed-active' : ''}`} />
                {activeMode === 'xray' && <div className="car-scanner-laser" />}

                <svg viewBox="0 0 1000 420" className="car-blueprint-svg" role="img" aria-label="2D side blueprint of Bugatti Chiron">
                  <defs>
                    <linearGradient id="carBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor={livery.secondary} />
                      <stop offset="55%" stopColor={livery.primary} stopOpacity="0.88" />
                      <stop offset="100%" stopColor={livery.secondary} />
                    </linearGradient>
                  </defs>
                  <ellipse cx="500" cy="335" rx="410" ry="20" fill="rgba(0, 0, 0, 0.65)" />
                  <path
                    d="M 110 270 C 105 240, 115 210, 140 195 C 180 190, 215 155, 275 140 C 365 118, 510 115, 620 150 C 720 185, 785 210, 835 225 C 870 235, 885 255, 875 275 L 865 292 L 135 292 Z"
                    fill="url(#carBodyGrad)"
                    stroke="#36D6F5"
                    strokeWidth="2"
                  />
                  <path d="M 680 165 C 520 150, 410 195, 410 240 C 410 275, 460 288, 620 288" fill="none" stroke="#eef0f5" strokeWidth="3.5" />
                  <circle cx="255" cy="292" r="46" fill="#0b0d14" stroke="#36D6F5" strokeWidth="2.5" />
                  <circle cx="255" cy="292" r="24" fill="none" stroke="#7a8296" strokeWidth="2" />
                  <circle cx="740" cy="292" r="46" fill="#0b0d14" stroke="#36D6F5" strokeWidth="2.5" />
                  <circle cx="740" cy="292" r="24" fill="none" stroke="#7a8296" strokeWidth="2" />
                </svg>
              </div>
            )}

            {selectedHotspot && (
              <div className="car-hotspot-drawer">
                <div className="car-hotspot-head">
                  <div>
                    <span className="car-hotspot-kicker">Subsystem telemetry</span>
                    <h4>{selectedHotspot.label}</h4>
                  </div>
                  <button
                    type="button"
                    className="car-hotspot-close"
                    aria-label="Close subsystem telemetry"
                    onClick={() => setSelectedHotspot(null)}
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="car-hotspot-status">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>Status: {selectedHotspot.status}</span>
                </div>

                <div className="car-hotspot-metrics">
                  {selectedHotspot.temp && <div><span>Temp</span><strong>{selectedHotspot.temp}</strong></div>}
                  {selectedHotspot.psi && <div><span>Boost</span><strong>{selectedHotspot.psi}</strong></div>}
                  {selectedHotspot.life && <div><span>Pad life</span><strong>{selectedHotspot.life}</strong></div>}
                  {selectedHotspot.downforce && <div><span>Downforce</span><strong>{selectedHotspot.downforce}</strong></div>}
                  {selectedHotspot.latency && <div><span>Shift</span><strong>{selectedHotspot.latency}</strong></div>}
                  {selectedHotspot.range && <div><span>Range</span><strong>{selectedHotspot.range}</strong></div>}
                </div>
              </div>
            )}
          </div>

          <div className="car-subsystem-bar">
            <div className="car-bar-label">
              <Cpu size={14} aria-hidden="true" />
              <span>W16 subsystems</span>
            </div>
            <div className="car-subsystem-list">
              {CHIRON_SPECS.hotspots.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setSelectedHotspot(h)}
                  className={`car-sub-btn${selectedHotspot?.id === h.id ? ' active' : ''}`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div className="car-hud-grid">
            <div className="car-hud-tile">
              <span className="car-hud-label">Road speed</span>
              <div className="car-hud-metric tabular">
                {speed} <span className="car-hud-metric-unit">mph</span>
              </div>
              <div className="car-hud-bar">
                <div style={{ width: `${(speed / CHIRON_SPECS.speedMax) * 100}%` }} />
              </div>
            </div>

            <div className="car-hud-tile">
              <span className="car-hud-label">Engine speed</span>
              <div className={`car-hud-metric tabular${rpm > 5800 ? ' is-redline' : ''}`}>
                {rpm.toLocaleString()} <span className="car-hud-metric-unit">rpm</span>
              </div>
              <div className="car-hud-bar">
                <div className={rpm > 5800 ? 'is-redline' : ''} style={{ width: `${(rpm / CHIRON_SPECS.rpmMax) * 100}%` }} />
              </div>
            </div>

            <div className="car-hud-tile">
              <span className="car-hud-label">Manifold boost</span>
              <div className="car-hud-metric tabular">
                {boost} <span className="car-hud-metric-unit">bar</span>
              </div>
              <div className="car-hud-sub">
                Downforce: <strong>{CHIRON_SPECS.downforce}</strong>
              </div>
            </div>

            <div className="car-hud-tile">
              <span className="car-hud-label">Tire pressure (TPMS)</span>
              <div className="car-tpms-grid tabular">
                <div className="car-tpms-item"><span>FL</span><strong>36.2 psi</strong></div>
                <div className="car-tpms-item"><span>FR</span><strong>36.4 psi</strong></div>
                <div className="car-tpms-item"><span>RL</span><strong>37.1 psi</strong></div>
                <div className="car-tpms-item"><span>RR</span><strong>37.0 psi</strong></div>
              </div>
            </div>

            <div className="car-hud-tile car-hud-tile--action">
              <button
                type="button"
                className={`car-throttle-btn ${isThrottling ? 'engaged' : ''}`}
                onMouseDown={() => setIsThrottling(true)}
                onMouseUp={() => setIsThrottling(false)}
                onMouseLeave={() => setIsThrottling(false)}
                onTouchStart={() => setIsThrottling(true)}
                onTouchEnd={() => setIsThrottling(false)}
                onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setIsThrottling(true); }}
                onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') setIsThrottling(false); }}
              >
                <Flame size={16} aria-hidden="true" />
                <span>{isThrottling ? 'Throttling W16' : 'Hold throttle test'}</span>
              </button>
              <span className="car-hud-sub">Hold to simulate load sweep</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CarShowcase;
