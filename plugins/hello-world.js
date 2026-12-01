// @name        Hello World
// @version     1.0.0
// @description Draws a red rectangle on the canvas
// @permissions write

more.createRect({ x: 100, y: 100, width: 200, height: 120, fill: '#ef4444' })
  .then(/** Notify the supplied value. */ () => more.notify('Red box created!'));