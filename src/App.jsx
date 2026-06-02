import { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sliders,
  BookOpen,
  Info,
  Tv,
  Maximize2,
  Minimize2,
  Gauge,
  Wind,
  Flame,
  Activity,
  Sparkles,
  HelpCircle,
  Cpu
} from 'lucide-react';

function App() {
  // --- STATE FOR INTERACTIVE CONTROLS ---
  const [v1, setV1] = useState(10); // Initial air speed (m/s)
  const [throatRatio, setThroatRatio] = useState(0.45); // Throat diameter ratio (decimal)
  const [rho, setRho] = useState(1.2); // Fluid density (kg/m³)
  const [P1, setP1] = useState(101325); // Initial pressure (Pa)

  const [isRunning, setIsRunning] = useState(true);
  const [isExposition, setIsExposition] = useState(false);

  // --- DERIVED CALCULATIONS ---
  const v2 = v1 / throatRatio;
  const v1_sq = v1 * v1;
  const v2_sq = v2 * v2;
  const term_half_rho = 0.5 * rho;
  const term_diff = v1_sq - v2_sq;
  const term_product = term_half_rho * term_diff;
  const P2 = P1 + term_product;
  const delta_P = P1 - P2;

  // --- REFS FOR THE SIMULATION LOOP ---
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const paramsRef = useRef({ v1, throatRatio, rho, P1, isRunning, v2, P2, delta_P });
  const ballYRef = useRef(200); // Visual ball position (y-axis)

  // Track parameters inside the loop without stale closure issues
  useEffect(() => {
    paramsRef.current = { v1, throatRatio, rho, P1, isRunning, v2, P2, delta_P };
  }, [v1, throatRatio, rho, P1, isRunning, v2, P2, delta_P]);

  // --- AUTOMATIC CONCLUSION ---
  let conclusionText = "Al aumentar la velocidad en la zona estrecha, la presión disminuye.";
  if (throatRatio < 0.45) {
    conclusionText = "La zona estrecha acelera mucho el flujo y la caída de presión es mayor.";
  } else if (throatRatio >= 0.70) {
    conclusionText = "Como la reducción del tubo es menor, la diferencia de presión también es menor.";
  }

  // --- BUTTON HANDLERS ---
  const handleReset = () => {
    setV1(10);
    setThroatRatio(0.45);
    setRho(1.2);
    setP1(101325);
    setIsRunning(true);
  };

  const toggleExposition = () => {
    setIsExposition(!isExposition);
  };

  // --- SIMULATION INITIALIZATION AND ANIMATION LOOP ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const width = canvas.width;
    const height = canvas.height;
    const Y_center = 180;
    const R_inlet = 75;

    // Tube horizontal limits
    const x_start = 50;
    const x_end = 750;

    // Radius function for the Venturi Tube
    const getRadiusAtX = (x, currentRatio) => {
      const R_throat = R_inlet * currentRatio;
      const x1 = 220; // End of inlet section
      const x2 = 340; // Start of throat section
      const x3 = 460; // End of throat section
      const x4 = 580; // Start of outlet section

      if (x < x1) {
        return R_inlet;
      } else if (x < x2) {
        const t = (x - x1) / (x2 - x1);
        const smoothT = (1 - Math.cos(t * Math.PI)) / 2;
        return R_inlet + (R_throat - R_inlet) * smoothT;
      } else if (x < x3) {
        return R_throat;
      } else if (x < x4) {
        const t = (x - x3) / (x4 - x3);
        const smoothT = (1 - Math.cos(t * Math.PI)) / 2;
        return R_throat + (R_inlet - R_throat) * smoothT;
      } else {
        return R_inlet;
      }
    };

    // Initialize tube flow particles
    const particleCount = 180;
    const particles = [];
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: x_start + Math.random() * (x_end - x_start),
        h_norm: -0.88 + Math.random() * 1.76, // normalized height from center (-1 to 1)
        speedOffset: 0.85 + Math.random() * 0.3 // organic speed variation
      });
    }

    // Initialize ping-pong ball blower air stream particles
    const airParticleCount = 35;
    const airParticles = [];
    for (let i = 0; i < airParticleCount; i++) {
      airParticles.push({
        x: 880 + (Math.random() - 0.5) * 16,
        y: 60 + Math.random() * 230,
        speed: 0.8 + Math.random() * 0.6,
        alpha: 0.5 + Math.random() * 0.5
      });
    }

    // Set initial ball visual position
    ballYRef.current = 290 - 20 - (v1 - 2) * 5.0;

    let lastTime = 0;

    const render = (time) => {
      const dt = lastTime ? (time - lastTime) / 1000 : 0.016;
      lastTime = time;

      const currentParams = paramsRef.current;
      const currentRatio = currentParams.throatRatio;
      const currentV1 = currentParams.v1;
      const currentRho = currentParams.rho;
      const currentP1 = currentParams.P1;
      const active = currentParams.isRunning;
      const currentV2 = currentParams.v2;
      const currentP2 = currentParams.P2;

      // 1. CLEAR CANVAS WITH A SEMI-TRANSPARENT LAYER FOR BEAUTIFUL GLOW TRAILS
      ctx.fillStyle = 'rgba(7, 9, 14, 0.25)';
      ctx.fillRect(0, 0, width, height);

      // --- CALCULATIONS FOR VISUALS ---
      // Directly read from currentParams for 100% mathematical consistency
      const P_min = 80000;
      const P_max = 105000;
      const t_press_1 = Math.max(0, Math.min(1, (currentP1 - P_min) / (P_max - P_min)));
      const t_press_2 = Math.max(0, Math.min(1, (currentP2 - P_min) / (P_max - P_min)));

      // Colors: Cool cyan (low pressure) -> Warm orange (high pressure)
      // Warm RGB: 255, 110, 50
      // Cool RGB: 0, 220, 255
      const interpolateColor = (t) => {
        const r = Math.round(0 + (255 - 0) * t);
        const g = Math.round(220 + (110 - 220) * t);
        const b = Math.round(255 + (50 - 255) * t);
        return { r, g, b };
      };

      const color1 = interpolateColor(t_press_1);
      const color2 = interpolateColor(t_press_2);

      // --- 2. DRAW VENTURI TUBE SOLID GLOW FILL ---
      const fillGrad = ctx.createLinearGradient(x_start, 0, x_end, 0);
      fillGrad.addColorStop(0, `rgba(${color1.r}, ${color1.g}, ${color1.b}, 0.12)`);
      fillGrad.addColorStop(0.24, `rgba(${color1.r}, ${color1.g}, ${color1.b}, 0.12)`);
      fillGrad.addColorStop(0.42, `rgba(${color2.r}, ${color2.g}, ${color2.b}, 0.18)`);
      fillGrad.addColorStop(0.50, `rgba(${color2.r}, ${color2.g}, ${color2.b}, 0.22)`);
      fillGrad.addColorStop(0.58, `rgba(${color2.r}, ${color2.g}, ${color2.b}, 0.18)`);
      fillGrad.addColorStop(0.76, `rgba(${color1.r}, ${color1.g}, ${color1.b}, 0.12)`);
      fillGrad.addColorStop(1.0, `rgba(${color1.r}, ${color1.g}, ${color1.b}, 0.12)`);

      ctx.beginPath();
      for (let x = x_start; x <= x_end; x += 3) {
        ctx.lineTo(x, Y_center - getRadiusAtX(x, currentRatio));
      }
      for (let x = x_end; x >= x_start; x -= 3) {
        ctx.lineTo(x, Y_center + getRadiusAtX(x, currentRatio));
      }
      ctx.closePath();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // --- 3. DRAW TUBE WALLS (GLOWING BORDERS) ---
      // Top wall
      ctx.beginPath();
      for (let x = x_start; x <= x_end; x += 3) {
        if (x === x_start) ctx.moveTo(x, Y_center - getRadiusAtX(x, currentRatio));
        else ctx.lineTo(x, Y_center - getRadiusAtX(x, currentRatio));
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Bottom wall
      ctx.beginPath();
      for (let x = x_start; x <= x_end; x += 3) {
        if (x === x_start) ctx.moveTo(x, Y_center + getRadiusAtX(x, currentRatio));
        else ctx.lineTo(x, Y_center + getRadiusAtX(x, currentRatio));
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Openings (Dashed lines at entry and exit)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);

      // Inlet opening
      ctx.beginPath();
      ctx.moveTo(x_start, Y_center - R_inlet);
      ctx.lineTo(x_start, Y_center + R_inlet);
      ctx.stroke();

      // Outlet opening
      ctx.beginPath();
      ctx.moveTo(x_end, Y_center - R_inlet);
      ctx.lineTo(x_end, Y_center + R_inlet);
      ctx.stroke();

      ctx.setLineDash([]); // Reset dashed style

      // --- 4. DRAW MANOMETERS (VERTICAL COLUMNS) ---
      const manometersX = [140, 400, 660];
      manometersX.forEach((x_m, index) => {
        const r_m = getRadiusAtX(x_m, currentRatio);
        const y_top_tube = Y_center - r_m;
        const columnHeight = 110;
        const colWidth = 18;

        // Draw fluid inside the columns depending on local pressure
        const isThroat = index === 1;
        const colP = isThroat ? currentP2 : currentP1;
        const colT = Math.max(0.04, Math.min(0.96, (colP - 70000) / (106000 - 70000)));
        const fluidHeight = colT * 95;

        // Fluid color corresponding to regional temperature/pressure
        const colColor = isThroat ? color2 : color1;
        ctx.fillStyle = `rgba(${colColor.r}, ${colColor.g}, ${colColor.b}, 0.7)`;

        ctx.fillRect(
          x_m - (colWidth / 2) + 1,
          y_top_tube - fluidHeight,
          colWidth - 2,
          fluidHeight
        );

        // Glass tubes outline
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x_m - (colWidth / 2), y_top_tube + 1);
        ctx.lineTo(x_m - (colWidth / 2), y_top_tube - columnHeight);
        ctx.lineTo(x_m + (colWidth / 2), y_top_tube - columnHeight);
        ctx.lineTo(x_m + (colWidth / 2), y_top_tube + 1);
        ctx.stroke();

        // Measurement ticks on glass walls
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let dy = 15; dy < columnHeight - 10; dy += 15) {
          ctx.moveTo(x_m - (colWidth / 2), y_top_tube - dy);
          ctx.lineTo(x_m - (colWidth / 2) + 4, y_top_tube - dy);

          ctx.moveTo(x_m + (colWidth / 2), y_top_tube - dy);
          ctx.lineTo(x_m + (colWidth / 2) - 4, y_top_tube - dy);
        }
        ctx.stroke();

        // Pressure labels above the manometers
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px var(--font-sans)';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${Math.round(colP).toLocaleString('es-ES')} Pa`,
          x_m,
          y_top_tube - columnHeight - 8
        );
      });

      // --- 5. DRAW VELOCITY VECTOR ARROWS ON THE AXIS ---
      const drawVelocityArrow = (x, vVal, isCyan) => {
        const arrowLength = Math.max(15, Math.min(100, vVal * 3));
        const color = isCyan ? 'rgba(0, 240, 255, 0.95)' : 'rgba(255, 179, 0, 0.95)';

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 3;

        // Main line
        ctx.beginPath();
        ctx.moveTo(x - arrowLength / 2, Y_center);
        ctx.lineTo(x + arrowLength / 2, Y_center);
        ctx.stroke();

        // Arrow head
        ctx.beginPath();
        ctx.moveTo(x + arrowLength / 2, Y_center);
        ctx.lineTo(x + arrowLength / 2 - 8, Y_center - 5);
        ctx.lineTo(x + arrowLength / 2 - 8, Y_center + 5);
        ctx.closePath();
        ctx.fill();

        // Value text
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12px var(--font-sans)';
        ctx.textAlign = 'center';
        ctx.fillText(`${vVal.toFixed(2)} m/s`, x, Y_center - 10);
      };

      // Draw inlet arrow
      drawVelocityArrow(140, currentV1, false);
      // Draw throat arrow (cyan, representing higher speed)
      drawVelocityArrow(400, currentV2, true);
      // Draw outlet arrow
      drawVelocityArrow(660, currentV1, false);


      // --- 6. UPDATE AND DRAW FLOW PARTICLES ---
      particles.forEach((p) => {
        const r = getRadiusAtX(p.x, currentRatio);

        // Fluid speed locally is inversely proportional to section height
        const localV = currentV1 * (R_inlet / r);

        if (active) {
          // dt * scale factor for visual speed
          p.x += localV * 0.18 * p.speedOffset;

          // Wrap around logic
          if (p.x > x_end) {
            p.x = x_start;
            p.h_norm = -0.88 + Math.random() * 1.76;
            p.speedOffset = 0.85 + Math.random() * 0.3;
          }
        }

        // Project y coordinate based on streamline ratio
        const p_y = Y_center + p.h_norm * r;

        // Dynamic color for particle matching local pressure
        const localP = currentP1 + 0.5 * currentRho * (currentV1 * currentV1 - localV * localV);
        const t_p = Math.max(0, Math.min(1, (localP - P_min) / (P_max - P_min)));
        const pColor = interpolateColor(t_p);

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p_y, 2.8, 0, 2 * Math.PI);
        ctx.fillStyle = `rgb(${pColor.r}, ${pColor.g}, ${pColor.b})`;
        ctx.shadowColor = `rgba(${pColor.r}, ${pColor.g}, ${pColor.b}, 0.6)`;
        ctx.shadowBlur = 2;
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      });

      // --- 7. DRAW TUBE LABELS & CALLOUTS (AT THE BOTTOM OF THE TUBE) ---
      const drawCallout = (x, y_anchor, text, isWarm) => {
        const y_text = y_anchor + 25;
        const color = isWarm ? '#ffa876' : '#00f0ff';
        
        // Line anchor indicator
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y_anchor);
        ctx.lineTo(x, y_anchor + 12);
        ctx.stroke();

        // Centered Text
        ctx.fillStyle = color;
        ctx.font = 'bold 13.5px var(--font-sans)';
        ctx.textAlign = 'center';
        ctx.fillText(text, x, y_text);
      };

      // Inlet label
      drawCallout(140, Y_center + R_inlet, 'Zona ancha: menor velocidad, mayor presión', true);
      // Throat label
      drawCallout(400, Y_center + getRadiusAtX(400, currentRatio), 'Zona estrecha: mayor velocidad, menor presión', false);
      // Outlet label
      drawCallout(660, Y_center + R_inlet, 'Zona ancha: menor velocidad, mayor presión', true);


      // --- 8. DRAW WIND BLOWER & FLOATING PING-PONG BALL ---
      // Draw Blower stand
      const bX = 880;
      const bY = 290;

      // Base Stand
      ctx.fillStyle = '#111827';
      ctx.fillRect(bX - 25, bY + 40, 50, 15);
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bX - 25, bY + 40, 50, 15);

      // Neck
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(bX - 8, bY + 20, 16, 20);
      ctx.strokeRect(bX - 8, bY + 20, 16, 20);

      // Nozzle Cup (Funnel)
      ctx.fillStyle = '#374151';
      ctx.beginPath();
      ctx.moveTo(bX - 18, bY + 20);
      ctx.lineTo(bX + 18, bY + 20);
      ctx.lineTo(bX + 24, bY);
      ctx.lineTo(bX - 24, bY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Nozzle mouth rim
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(bX - 26, bY - 3, 52, 4);

      // Update and draw air stream lines
      airParticles.forEach((ap) => {
        if (active) {
          // Flow speed depends on v1
          ap.y -= (currentV1 * 0.16 + ap.speed * 0.8);
          // If air particle rises above top limit, reset it down to nozzle mouth
          if (ap.y < 50) {
            ap.y = bY - 4;
            ap.x = bX + (Math.random() - 0.5) * 24;
            ap.alpha = 0.55 + Math.random() * 0.45;
          }
        }

        // Alpha fades as particles rise
        const distancePercent = (bY - ap.y) / (bY - 50);
        const currentAlpha = Math.max(0, ap.alpha * (1 - distancePercent));

        ctx.fillStyle = `rgba(6, 182, 212, ${currentAlpha})`;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, 1.6, 0, 2 * Math.PI);
        ctx.fill();
      });

      // Target y position for the ball depends smoothly on air speed v1
      const targetBallY = bY - 35 - (currentV1 - 2) * 5.2;

      // Easing transition
      if (active) {
        ballYRef.current += (targetBallY - ballYRef.current) * 0.08;
      }

      // Physics jitter to make it float dynamically
      const jitterX = active ? (Math.random() - 0.5) * 1.6 : 0;
      const jitterY = active ? (Math.random() - 0.5) * 1.6 : 0;
      const finalBallX = bX + jitterX;
      const finalBallY = ballYRef.current + jitterY;

      // Draw the Ping Pong Ball (sphere visual using radial gradient)
      const ballRadius = 14;
      const ballGrad = ctx.createRadialGradient(
        finalBallX - 4,
        finalBallY - 4,
        2,
        finalBallX,
        finalBallY,
        ballRadius
      );
      ballGrad.addColorStop(0, '#fffeec'); // Shine highlight
      ballGrad.addColorStop(0.2, '#ffa33a'); // Orange base
      ballGrad.addColorStop(1, '#cb3c00'); // Shadow

      ctx.beginPath();
      ctx.arc(finalBallX, finalBallY, ballRadius, 0, 2 * Math.PI);
      ctx.fillStyle = ballGrad;
      ctx.fill();

      // Fine dark border around the ball
      ctx.strokeStyle = '#07090e';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Dynamic arrow indicator and label for the ball
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);

      ctx.beginPath();
      ctx.moveTo(finalBallX - ballRadius - 4, finalBallY);
      ctx.lineTo(finalBallX - 70, finalBallY);
      ctx.stroke();

      ctx.setLineDash([]);

      // Arrowhead pointing to the ball
      ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
      ctx.beginPath();
      ctx.moveTo(finalBallX - ballRadius - 4, finalBallY);
      ctx.lineTo(finalBallX - ballRadius - 10, finalBallY - 4);
      ctx.lineTo(finalBallX - ballRadius - 10, finalBallY + 4);
      ctx.closePath();
      ctx.fill();

      // Label text (aligned to the left of the arrow)
      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 11px var(--font-sans)';
      ctx.textAlign = 'right';
      ctx.fillText('Pelota flotante por', finalBallX - 76, finalBallY - 4);
      ctx.fillText('diferencia de presión', finalBallX - 76, finalBallY + 8);

      // Warning note below the soplador base (Centered static note)
      ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
      ctx.font = 'italic 10px var(--font-sans)';
      ctx.textAlign = 'center';
      ctx.fillText('La pelota es un ejemplo visual complementario;', bX, 368);
      ctx.fillText('la demostración principal de Bernoulli está en el tubo Venturi.', bX, 381);

      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return (
    <div className={`app-container ${isExposition ? 'exposition-mode' : ''}`}>
      {/* HEADER SECTION */}
      <header className="lab-header glass-card">
        <div className="header-badge">
          <Activity size={16} className="neon-pulse" />
          <span>LABORATORIO VIRTUAL DE FÍSICA</span>
        </div>
        <h1>Túnel de viento interactivo: <span className="highlight">Principio de Bernoulli</span></h1>
        <p className="subtitle">
          Explora la relación entre la velocidad de un fluido, su sección transversal y la presión estática en tiempo real.
        </p>

        {/* Toggle Mode Button */}
        <button
          onClick={toggleExposition}
          className={`btn-expo ${isExposition ? 'active' : ''}`}
          title="Alternar entre vista normal y modo presentación en pantalla completa"
        >
          {isExposition ? (
            <>
              <Minimize2 size={18} />
              <span>Salir de Exposición</span>
            </>
          ) : (
            <>
              <Maximize2 size={18} />
              <span>Modo Exposición</span>
            </>
          )}
        </button>
      </header>

      {/* MAIN LAB GRID */}
      <div className="lab-grid">

        {/* PART 1: SIMULATION VISUAL PANEL */}
        <section className="sim-panel glass-card border-cyan">
          <div className="card-header">
            <div className="card-title">
              <Sparkles size={18} className="icon-cyan" />
              <h2>Simulación de Flujo Venturi</h2>
            </div>

            {/* PLAYBACK CONTROLS */}
            <div className="sim-actions">
              <button
                onClick={() => setIsRunning(true)}
                className={`btn-control ${isRunning ? 'active green' : ''}`}
                disabled={isRunning}
              >
                <Play size={14} />
                <span>Iniciar</span>
              </button>
              <button
                onClick={() => setIsRunning(false)}
                className={`btn-control ${!isRunning ? 'active red' : ''}`}
                disabled={!isRunning}
              >
                <Pause size={14} />
                <span>Pausar</span>
              </button>
              <button
                onClick={handleReset}
                className="btn-control reset"
              >
                <RotateCcw size={14} />
                <span>Reiniciar</span>
              </button>
            </div>
          </div>

          {/* THE CANVAS CONTAINER */}
          <div className="canvas-wrapper">
            <canvas
              ref={canvasRef}
              width={1000}
              height={400}
              className="physics-canvas"
            />
          </div>
          <p className="ball-note">
            * La pelota es un ejemplo visual complementario; la demostración principal de Bernoulli está en el tubo Venturi.
          </p>
        </section>

        {/* PART 2: CONTROLS INTERACTIVE PANEL */}
        <section className="controls-panel glass-card border-amber">
          <div className="card-header">
            <div className="card-title">
              <Sliders size={18} className="icon-amber" />
              <h2>Controles del Laboratorio</h2>
            </div>
          </div>

          <div className="sliders-container">
            {/* CONTROL 1: INITIAL VELOCITY */}
            <div className="slider-box">
              <div className="slider-info">
                <span className="var-label"><Wind size={14} /> Velocidad Inicial (v₁)</span>
                <span className="var-value">{v1.toFixed(1)} <small>m/s</small></span>
              </div>
              <input
                type="range"
                min="2"
                max="30"
                step="0.5"
                value={v1}
                onChange={(e) => setV1(parseFloat(e.target.value))}
                className="slider-input cyan"
              />
              <div className="slider-limits">
                <span>2 m/s</span>
                <span>30 m/s</span>
              </div>
            </div>

            {/* CONTROL 2: THROAT RATIO */}
            <div className="slider-box">
              <div className="slider-info">
                <span className="var-label"><Gauge size={14} /> Ancho Estrechamiento (throatRatio)</span>
                <span className="var-value">{Math.round(throatRatio * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.25"
                max="0.90"
                step="0.01"
                value={throatRatio}
                onChange={(e) => setThroatRatio(parseFloat(e.target.value))}
                className="slider-input amber"
              />
              <div className="slider-limits">
                <span>25% (muy estrecho)</span>
                <span>90% (ancho)</span>
              </div>
            </div>

            {/* CONTROL 3: DENSITY */}
            <div className="slider-box">
              <div className="slider-info">
                <span className="var-label"><Cpu size={14} /> Densidad del Fluido (ρ)</span>
                <span className="var-value">{rho.toFixed(2)} <small>kg/m³</small></span>
              </div>
              <input
                type="range"
                min="0.8"
                max="2.0"
                step="0.05"
                value={rho}
                onChange={(e) => setRho(parseFloat(e.target.value))}
                className="slider-input purple"
              />
              <div className="slider-limits">
                <span>0.8 kg/m³ (gas ligero)</span>
                <span>2.0 kg/m³ (gas denso)</span>
              </div>
            </div>

            {/* CONTROL 4: INITIAL PRESSURE */}
            <div className="slider-box">
              <div className="slider-info">
                <span className="var-label"><Flame size={14} /> Presión Inicial (P₁)</span>
                <span className="var-value">{P1.toLocaleString('es-ES')} <small>Pa</small></span>
              </div>
              <input
                type="range"
                min="95000"
                max="105000"
                step="100"
                value={P1}
                onChange={(e) => setP1(parseInt(e.target.value))}
                className="slider-input red"
              />
              <div className="slider-limits">
                <span>95.000 Pa</span>
                <span>105.000 Pa</span>
              </div>
            </div>
          </div>
        </section>

        {/* PART 3: BERNOULLI FORMULA PANEL */}
        <section className="formula-panel glass-card border-pink">
          <div className="card-header">
            <div className="card-title">
              <BookOpen size={18} className="icon-pink" />
              <h2>Ecuación de Bernoulli</h2>
            </div>
          </div>

          <div className="formula-content">
            {/* General Formula */}
            <div className="formula-block general">
              <div className="math-label">Ecuación General de Bernoulli</div>
              <div className="math-display text-glow-pink">
                P + <span className="frac"><span className="num">1</span><span className="den">2</span></span>ρv<sup>2</sup> + ρgh = constante
              </div>
            </div>

            <p className="formula-explanation">
              Como el tubo Venturi es completamente <strong>horizontal</strong>, la altura del fluido es la misma en cualquier sección (<span className="math-inline">h<sub>1</sub> = h<sub>2</sub></span>). Por lo tanto, el término de energía potencial gravitatoria (<span className="math-inline">ρgh</span>) se cancela, dándonos la <strong>fórmula simplificada</strong>:
            </p>

            {/* Simplified Formula */}
            <div className="formula-block simplified">
              <div className="math-display text-glow-cyan">
                P<sub>1</sub> + <span className="frac"><span className="num">1</span><span className="den">2</span></span>ρv<sub>1</sub><sup>2</sup> = P<sub>2</sub> + <span className="frac"><span className="num">1</span><span className="den">2</span></span>ρv<sub>2</sub><sup>2</sup>
              </div>
            </div>

            <p className="formula-explanation">
              Para analizar lo que ocurre en la zona estrecha, despejamos la presión estática final (<span className="math-inline">P<sub>2</sub></span>), lo que revela cómo cambia la presión con la velocidad:
            </p>

            {/* Solved Formula */}
            <div className="formula-block solved">
              <div className="math-display text-glow-orange">
                P<sub>2</sub> = P<sub>1</sub> + <span className="frac"><span className="num">1</span><span className="den">2</span></span>ρ(v<sub>1</sub><sup>2</sup> - v<sub>2</sub><sup>2</sup>)
              </div>
            </div>
          </div>
        </section>

        {/* PART 4: LIVE CALCULATION PANEL */}
        <section className="calc-panel glass-card border-green">
          <div className="card-header">
            <div className="card-title">
              <Activity size={18} className="icon-cyan" />
              <h2>Cálculo en Vivo y Paso a Paso</h2>
            </div>
          </div>

          <div className="calc-content">
            {/* Live Data Summary */}
            <div className="data-grid">
              <div className="data-item">
                <span className="var-sym">ρ</span>
                <span className="var-val-small">{rho.toFixed(2)} kg/m³</span>
              </div>
              <div className="data-item">
                <span className="var-sym">v₁</span>
                <span className="var-val-small">{v1.toFixed(2)} m/s</span>
              </div>
              <div className="data-item">
                <span className="var-sym text-cyan">v₂</span>
                <span className="var-val-small text-cyan">{v2.toFixed(2)} m/s</span>
              </div>
              <div className="data-item">
                <span className="var-sym">P₁</span>
                <span className="var-val-small">{P1.toLocaleString('es-ES')} Pa</span>
              </div>
            </div>

            {/* Step-by-step Math Display */}
            <div className="math-step-by-step">
              <div className="step-row">
                <span className="step-num">1.</span>
                <span className="step-expr">Calcular v₂ por continuidad:</span>
                <span className="step-math">v<sub>2</sub> = v<sub>1</sub> / throatRatio</span>
                <span className="step-value">v<sub>2</sub> = {v1.toFixed(2)} / {throatRatio.toFixed(2)} = <strong>{v2.toFixed(2)} m/s</strong></span>
              </div>

              <div className="step-row">
                <span className="step-num">2.</span>
                <span className="step-expr">Ecuación despejada de P₂:</span>
                <span className="step-math">P<sub>2</sub> = P<sub>1</sub> + ½ · ρ · (v<sub>1</sub><sup>2</sup> - v<sub>2</sub><sup>2</sup>)</span>
                <span className="step-value">P<sub>2</sub> = {P1.toLocaleString('es-ES')} + ½ · {rho.toFixed(2)} · ({v1.toFixed(0)}<sup>2</sup> - {v2.toFixed(2)}<sup>2</sup>)</span>
              </div>

              <div className="step-row">
                <span className="step-num">3.</span>
                <span className="step-expr">Resolver diferencias de velocidad:</span>
                <span className="step-math">P<sub>2</sub> = {P1.toLocaleString('es-ES')} + {term_half_rho.toFixed(2)} · ({v1_sq.toFixed(2)} - {v2_sq.toFixed(2)})</span>
                <span className="step-value">P<sub>2</sub> = {P1.toLocaleString('es-ES')} + {term_half_rho.toFixed(2)} · ({term_diff.toFixed(2)})</span>
              </div>

              <div className="step-row">
                <span className="step-num">4.</span>
                <span className="step-expr">Efecto de la presión dinámica:</span>
                <span className="step-math">P<sub>2</sub> = {P1.toLocaleString('es-ES')} + ({term_product.toFixed(2)})</span>
                <span className="step-value">P<sub>2</sub> = <strong>{P2.toFixed(2)} Pa</strong></span>
              </div>

              <div className="step-row result">
                <span className="step-num">★</span>
                <span className="step-expr">Caída de Presión (ΔP):</span>
                <span className="step-math">ΔP = P<sub>1</sub> - P<sub>2</sub></span>
                <span className="step-value font-big">ΔP = <strong>{delta_P.toFixed(2)} Pa</strong></span>
              </div>
            </div>

            {/* CONCLUSION CARD */}
            <div className="conclusion-badge">
              <Info size={18} className="icon-cyan" />
              <p className="conclusion-text">{conclusionText}</p>
            </div>
          </div>
        </section>

      </div>

      {/* EXPLANATIONS SECTION - AUTOMATICALLY HIDDEN IN EXPOSITION MODE FOR SCREEN OPTIMIZATION */}
      {!isExposition && (
        <footer className="explanation-section grid-2">

          {/* WHAT ARE WE DEMONSTRATING */}
          <article className="explanation-card glass-card">
            <div className="card-title">
              <HelpCircle size={20} className="icon-cyan" />
              <h2>¿Qué estamos demostrando?</h2>
            </div>
            <p className="exp-text">
              Este experimento muestra de manera interactiva el <strong>Principio de Bernoulli</strong>. Cuando un fluido (en este caso, el aire) entra en una zona más estrecha del conducto, su velocidad necesariamente aumenta para mantener constante el flujo volumétrico (Principio de Continuidad).
            </p>
            <p className="exp-text">
              Como la energía total del fluido en movimiento se conserva, el aumento de energía cinética (velocidad) debe compensarse con una disminución de su energía de presión (presión estática). Por eso, en la <strong>zona estrecha del tubo Venturi, vemos mayor velocidad y menor presión</strong>.
            </p>
          </article>

          {/* REAL WORLD APPLICATIONS */}
          <article className="explanation-card glass-card">
            <div className="card-title">
              <Info size={20} className="icon-amber" />
              <h2>Aplicaciones Reales del Principio</h2>
            </div>
            <ul className="apps-list">
              <li>
                <div className="app-icon">✈️</div>
                <div className="app-desc">
                  <strong>Alas de avión (Sustentación):</strong> El aire fluye más rápido sobre la parte superior curva del ala que por la parte inferior plana. Esto crea una diferencia de presión hacia arriba que levanta la aeronave.
                </div>
              </li>
              <li>
                <div className="app-icon">💨</div>
                <div className="app-desc">
                  <strong>Atomizadores o perfumes:</strong> Al presionar la bomba se sopla aire a gran velocidad sobre un tubo sumergido. La caída de presión en la boquilla succiona el líquido y lo expulsa como aerosol.
                </div>
              </li>
              <li>
                <div className="app-icon">🎈</div>
                <div className="app-desc">
                  <strong>Pelotas que flotan en chorros de aire:</strong> La alta velocidad del chorro central genera una zona de baja presión. Si la pelota intenta salir, la presión mayor del aire circundante la empuja de regreso al centro.
                </div>
              </li>
            </ul>
          </article>

        </footer>
      )}

      {/* MINI FOOTER */}
      <footer className="lab-credits">
        <p>Laboratorio Digital Bernoulli</p>
      </footer>
    </div>
  );
}

export default App;
