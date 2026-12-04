export function createInput(canvas) {
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    thrust: false,
    brake: false,
    turnLeft: false,
    turnRight: false,
    scan: false,
    survey: false,
    confirm: false
  };

  const pressed = {
    scan: false,
    survey: false,
    confirm: false
  };

  const mouse = {
    x: 0,
    y: 0,
    clicked: false,
    clickX: 0,
    clickY: 0
  };

  function onKeyDown(e) {
    const code = e.code;
    const key = e.key.toLowerCase();

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'Enter'].includes(code) || key === ' ') {
      e.preventDefault();
    }

    if (code === 'ArrowUp' || code === 'KeyW') keys.thrust = true;
    if (code === 'ArrowDown' || code === 'KeyS') keys.brake = true;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.turnLeft = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.turnRight = true;

    if (code === 'Space' || key === ' ') {
      if (!keys.scan) pressed.scan = true;
      keys.scan = true;
    }
    if (code === 'KeyE' || key === 'e') {
      if (!keys.survey) pressed.survey = true;
      keys.survey = true;
    }
    if (code === 'Enter' || code === 'NumpadEnter') {
      if (!keys.confirm) pressed.confirm = true;
      keys.confirm = true;
    }
  }

  function onKeyUp(e) {
    const code = e.code;
    const key = e.key.toLowerCase();

    if (code === 'ArrowUp' || code === 'KeyW') keys.thrust = false;
    if (code === 'ArrowDown' || code === 'KeyS') keys.brake = false;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.turnLeft = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.turnRight = false;

    if (code === 'Space' || key === ' ') keys.scan = false;
    if (code === 'KeyE' || key === 'e') keys.survey = false;
    if (code === 'Enter' || code === 'NumpadEnter') keys.confirm = false;
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    isThrust() { return keys.thrust; },
    isBrake() { return keys.brake; },
    isTurnLeft() { return keys.turnLeft; },
    isTurnRight() { return keys.turnRight; },
    wasScanPressed() {
      const val = pressed.scan;
      pressed.scan = false;
      return val;
    },
    wasSurveyPressed() {
      const val = pressed.survey;
      pressed.survey = false;
      return val;
    },
    wasConfirmPressed() {
      const val = pressed.confirm;
      pressed.confirm = false;
      return val;
    },
    getMouse() {
      return { x: mouse.x, y: mouse.y };
    },
    consumeClick() {
      if (mouse.clicked) {
        mouse.clicked = false;
        return { x: mouse.clickX, y: mouse.clickY };
      }
      return null;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
    }
  };
}
