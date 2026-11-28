import { MiniRound, readiness, bodyPose, ICONS } from './mini/engine.js';
import {
  makeChart,
  contain,
  pointInArena,
  fitCameraTargets
} from './round.js?v=0.1.2';
import { cameraRestriction, cameraFailure } from './camera-status.js';

function setup(root) {
  const q = (key) => root.querySelector('[data-haw-' + key + ']');
  const messages = JSON.parse(root.dataset.messages);
  const t = (key) => messages[key] || key;
  const canvas = q('canvas'),
    ctx = canvas.getContext('2d'),
    video = q('video');
  if (!ctx) return;
  let phase = 'idle',
    mode = '',
    epoch = 0,
    stream = null,
    detector = null,
    sampling = false,
    raf = 0,
    startAt = 0,
    lastVideo = -1,
    lastSample = 0,
    slowSamples = 0,
    pose = null,
    points = null,
    round = null,
    settings = null,
    audio = null,
    nextBeat = 0,
    blink = '',
    blinkAt = 0,
    launchUntil = 0,
    activeTones = new Set();
  function tell(message) {
    if (q('status').textContent !== message) q('status').textContent = message;
  }
  function sound(freq, len = 0.12, volume = 0.08) {
    if (!audio || audio.state !== 'running') return;
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + len);
    osc.connect(gain).connect(audio.destination);
    activeTones.add(osc);
    osc.onended = () => {
      activeTones.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };
    osc.start();
    osc.stop(at + len);
  }
  function release() {
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    video.hidden = true;
    detector?.close();
    detector = null;
    sampling = false;
    for (const osc of activeTones) {
      try {
        osc.stop();
      } catch {}
    }
    activeTones.clear();
    if (audio) {
      audio.close().catch(() => {});
      audio = null;
    }
    pose = null;
    points = null;
  }
  function buttons(active) {
    q('camera').hidden = active;
    q('practice').hidden = active;
    q('hit').hidden = !active || mode !== 'practice';
    q('stop').hidden = !active;
    q('hit').disabled = phase !== 'playing';
    root.classList.toggle('is-playing', active);
  }
  function stop(result = false, reason = t('Game ended.')) {
    const restoreFocus =
      root.contains(document.activeElement) &&
      document.activeElement !== q('full');
    ++epoch;
    phase = 'idle';
    release();
    buttons(false);
    draw(0, false);
    q('intro').hidden = false;
    if (restoreFocus)
      q(mode === 'practice' ? 'practice' : 'camera').focus({
        preventScroll: true
      });
    if (result && round) {
      const r = round.result(),
        hits = r.counts.PERFECT + r.counts.JUST + r.counts.GREAT;
      tell(
        (mode === 'practice' ? t('Practice result') : t('Game result')) +
          '：' +
          r.score.toLocaleString() +
          t(' points · Catches ') +
          hits +
          ' / ' +
          r.total +
          t(' · Best combo ') +
          r.maxCombo +
          (r.counts.UNTRACKED ? t(' · Not detected ') + r.counts.UNTRACKED : '')
      );
    } else tell(reason);
  }
  function cue(status) {
    blink = status;
    blinkAt = performance.now();
    if (settings.effects) sound(status === 'PERFECT' ? 880 : 660);
  }
  function xy(target, box, w, h) {
    if (mode === 'camera' && pose && video.videoWidth) {
      return pointInArena(
        {
          x: pose.origin.x + target.x * pose.scale,
          y: pose.origin.y - target.y * pose.scale
        },
        box,
        video.videoWidth,
        video.videoHeight,
        true
      );
    }
    return { x: w * (0.5 - target.x * 0.27), y: h * (0.61 - target.y * 0.48) };
  }
  function draw(time, active = true) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (
      canvas.width !== Math.round(w * scale) ||
      canvas.height !== Math.round(h * scale)
    ) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!active) return;
    const box = video.videoWidth
      ? contain(w, h, video.videoWidth, video.videoHeight)
      : null;
    if (box && points)
      for (const side of ['left', 'right']) {
        const p = points[side + 'Wrist'];
        if (!p || p.score < 0.5) continue;
        const a = pointInArena(
          p,
          box,
          video.videoWidth,
          video.videoHeight,
          true
        );
        ctx.strokeStyle = '#8cfbc1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 13, 0, Math.PI * 2);
        ctx.stroke();
      }
    if (phase === 'playing')
      for (const n of round.notes) {
        if (
          n.status !== 'pending' ||
          time < n.spawn ||
          time > n.time + n.rules.window
        )
          continue;
        if (mode === 'camera' && !pose) continue;
        const dest = xy(n.target, box, w, h),
          fraction = Math.min(
            1,
            Math.max(0, (time - n.spawn) / (n.time - n.spawn))
          );
        const x = Math.max(22, Math.min(w - 22, dest.x)),
          y = Math.max(24, Math.min(h - 24, dest.y));
        ctx.beginPath();
        ctx.arc(x, y, 22 + (1 - fraction) * 14, 0, Math.PI * 2);
        ctx.fillStyle = '#111033b8';
        ctx.fill();
        ctx.strokeStyle = fraction > 0.86 ? '#ffe780' : '#c28aff';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 25, -Math.PI / 2, Math.PI * 2 * fraction - Math.PI / 2);
        ctx.strokeStyle = '#83edff';
        ctx.stroke();
        const icon = ICONS[settings.target]?.[n.part];
        ctx.font = '25px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon?.startsWith('hand') ? '✋' : icon || '🍓', x, y + 1);
      }
    if (phase === 'countdown' || (blink && performance.now() - blinkAt < 650)) {
      ctx.font = '800 ' + (phase === 'countdown' ? 54 : 27) + 'px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe995';
      ctx.fillText(
        phase === 'countdown'
          ? String(Math.max(1, Math.ceil((startAt - performance.now()) / 1000)))
          : blink,
        w / 2,
        h * 0.36
      );
    }
  }
  function update() {
    q('score').textContent = round.score.toLocaleString();
    q('combo').textContent = round.combo;
  }
  function tick(now, stamp) {
    if (epoch !== stamp || phase === 'idle') return;
    const time = Math.max(0, (now - startAt) / 1000);
    if (
      mode === 'camera' &&
      detector &&
      !sampling &&
      video.readyState >= 2 &&
      video.currentTime !== lastVideo &&
      now - lastSample >= 55
    ) {
      lastVideo = video.currentTime;
      lastSample = now;
      sampling = true;
      const width = video.videoWidth,
        height = video.videoHeight;
      detector
        .detect(video)
        .then((found) => {
          if (epoch !== stamp) return;
          const meta = { width, height, ageMs: performance.now() - now };
          slowSamples = meta.ageMs > 400 ? slowSamples + 1 : 0;
          if (slowSamples >= 3) {
            stop(
              false,
              t(
                'Pose detection is too slow on this device. Try a browser with WebGL or use practice mode.'
              )
            );
            return;
          }
          points = found && meta.ageMs <= 400 ? found : null;
          pose = points ? bodyPose(points, meta) : null;
          if (phase === 'calibrate' && pose && readiness(points, meta).ready) {
            fitCameraTargets(round.notes, pose, width, height);
            phase = 'countdown';
            startAt = performance.now() + 3000;
            tell(t('Upper body detected. Get ready.'));
          }
          if (phase === 'playing' && now >= startAt && pose) {
            const hits = round.submit(pose, (now - startAt) / 1000, meta);
            if (hits.length) cue(hits[0].status);
          }
        })
        .catch(() => {
          if (epoch === stamp)
            stop(
              false,
              t(
                'Pose detection stopped. Reconnect the camera or try practice mode.'
              )
            );
        })
        .finally(() => {
          if (epoch === stamp) sampling = false;
        });
    }
    if (phase === 'calibrate' && now > launchUntil) {
      stop(
        false,
        t(
          'Step back until your shoulders, elbows, and wrists are visible, then try again.'
        )
      );
      return;
    }
    if (phase === 'countdown' && now >= startAt) {
      phase = 'playing';
      buttons(true);
      if (
        mode === 'practice' &&
        (document.activeElement === document.body ||
          document.activeElement === root)
      )
        q('hit').focus({ preventScroll: true });
      tell(
        mode === 'practice'
          ? t('Catch when the target lights up.')
          : t('Move your hands to the targets.')
      );
    }
    if (phase === 'playing') {
      if (mode === 'practice')
        for (const note of round.notes) note.tracked = true;
      if (time >= settings.seconds) {
        round.expire(settings.seconds + 1);
        update();
        q('time').textContent = '0';
        stop(true);
        return;
      }
      round.expire(time);
      update();
      q('time').textContent = Math.max(0, Math.ceil(settings.seconds - time));
      if (settings.bgm && time >= nextBeat) {
        sound(
          [220, 277.18, 329.63, 277.18][Math.round(nextBeat * 2) % 4],
          0.2,
          0.034
        );
        nextBeat += 0.5;
      }
    }
    draw(time);
    raf = requestAnimationFrame((t) => tick(t, stamp));
  }
  async function begin(nextMode) {
    if (phase !== 'idle') return;
    const stamp = ++epoch;
    mode = nextMode;
    phase = 'loading';
    settings = JSON.parse(root.dataset.config);
    settings.seconds = [30, 45, 60].includes(Number(settings.seconds))
      ? Number(settings.seconds)
      : 30;
    round = new MiniRound(makeChart(settings.seconds, settings.level));
    nextBeat = 0;
    blink = '';
    lastVideo = -1;
    lastSample = 0;
    slowSamples = 0;
    q('time').textContent = settings.seconds;
    update();
    q('intro').hidden = true;
    buttons(true);
    if (mode === 'practice') root.focus({ preventScroll: true });
    if (settings.bgm || settings.effects) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        audio = AC ? new AC() : null;
        audio?.resume().catch(() => {});
      } catch {}
    }
    if (mode === 'camera') {
      const restriction = cameraRestriction();
      if (restriction === 'insecure' || !navigator.mediaDevices?.getUserMedia) {
        stop(
          false,
          t(
            'Camera play requires HTTPS and a compatible browser. You can still practice.'
          )
        );
        return;
      }
      if (restriction === 'policy') {
        stop(
          false,
          t(
            'This page blocks camera access. Open the game page directly or contact the site administrator.'
          )
        );
        return;
      }
      tell(t('Preparing the camera. Allow access when your browser asks.'));
      let timer = 0;
      let cameraOpened = false;
      const within = (task, ms) =>
        Promise.race([
          task,
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error('camera-timeout')), ms);
          })
        ]).finally(() => clearTimeout(timer));
      try {
        const permission = navigator.mediaDevices
          .getUserMedia({
            audio: false,
            video: {
              facingMode: 'user',
              width: { ideal: 640 },
              height: { ideal: 480 }
            }
          })
          .then((s) => {
            if (epoch !== stamp) {
              s.getTracks().forEach((t) => t.stop());
              throw Error('cancelled');
            }
            return s;
          });
        const localStream = await within(permission, 25000);
        if (epoch !== stamp) {
          localStream.getTracks().forEach((t) => t.stop());
          return;
        }
        cameraOpened = true;
        stream = localStream;
        localStream.getVideoTracks().forEach((track) =>
          track.addEventListener(
            'ended',
            () => {
              if (epoch === stamp) stop(false, t('The camera disconnected.'));
            },
            { once: true }
          )
        );
        video.srcObject = localStream;
        video.hidden = false;
        await within(video.play(), 12000);
        if (epoch !== stamp) return;
        tell(t('Loading pose detection on this device.'));
        const { createPoseDetector } = await within(
          import('./movenet.js?v=0.1.5.2'),
          30000
        );
        if (epoch !== stamp) return;
        const setup = createPoseDetector();
        let abandoned = false;
        setup.then(
          (created) => {
            if (abandoned) created.close();
          },
          () => {}
        );
        const created = await within(setup, 30000).catch((error) => {
          abandoned = true;
          throw error;
        });
        if (epoch !== stamp) {
          created.close();
          return;
        }
        detector = created;
        phase = 'calibrate';
        launchUntil = performance.now() + 25000;
        tell(t('Move so your shoulders, elbows, and wrists fit on screen.'));
      } catch (e) {
        if (epoch === stamp) {
          const failures = {
            denied:
              'Camera access was denied. Check camera permission for this site and in your device settings.',
            missing:
              'No usable camera was found. Connect a camera or use practice mode.',
            unavailable:
              'The camera could not be read. Close other apps using it, then try again.',
            startup:
              'Could not start the camera. Check permission and connection, or try practice mode.'
          };
          stop(false, t(failures[cameraOpened ? 'startup' : cameraFailure(e)]));
        }
        return;
      } finally {
        clearTimeout(timer);
      }
    } else {
      phase = 'countdown';
      startAt = performance.now() + 3000;
      tell(t('Get ready to practice.'));
    }
    raf = requestAnimationFrame((t) => tick(t, stamp));
  }
  function hit() {
    if (phase !== 'playing' || mode !== 'practice') return;
    const time = (performance.now() - startAt) / 1000;
    const n = round.notes.find(
      (x) => x.status === 'pending' && Math.abs(x.time - time) <= x.rules.window
    );
    if (!n) return;
    const hits = round.submit(
      { points: { [n.part]: { ...n.target, score: 1 } } },
      time
    );
    if (hits.length) {
      cue(hits[0].status);
      update();
    }
  }
  q('camera').onclick = () => begin('camera');
  q('practice').onclick = () => begin('practice');
  q('stop').onclick = () => stop();
  q('hit').onclick = hit;
  canvas.addEventListener('pointerdown', hit);
  root.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target === root) {
      e.preventDefault();
      hit();
    }
  });
  q('full').onclick = async () => {
    try {
      if (document.fullscreenElement === root) await document.exitFullscreen();
      else if (root.requestFullscreen) await root.requestFullscreen();
      else throw Error('unavailable');
    } catch {
      tell(
        t('Use your browser fullscreen or device mirroring on this device.')
      );
    }
  };
  document.addEventListener(
    'fullscreenchange',
    () =>
      (q('full').textContent =
        document.fullscreenElement === root
          ? t('Exit fullscreen')
          : t('Fullscreen'))
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && phase !== 'idle')
      stop(false, t('Game ended when you left the page.'));
  });
  window.addEventListener('pagehide', () => {
    if (phase !== 'idle') stop();
  });
  root.tabIndex = 0;
}
document.querySelectorAll('[data-haw-game]').forEach(setup);
