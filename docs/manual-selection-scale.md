# Proportional selection scaling

Select at least two unlocked layers and open the inspector's Layout tab. **Scale selection** accepts 1–1000 percent: 150 enlarges the arrangement by half; 50 halves it. Apply scale resets the input to 100 percent.

The anchor is the top-left of the unlocked layers' visual bounding box. Positions, dimensions, nested group geometry, path points and auto-layout spacing scale together. Rotation angles remain unchanged. Locked root layers remain stationary.

**Scale text and appearance** also scales numeric font size, letter spacing, border/stroke width, corner radius and padding properties. Turn it off to keep those appearance values while changing geometry. This is a layer operation, not browser zoom; the resulting geometry is saved and exported. Each application is one undoable change, including nested content.

Linked component instances, including ones inside groups, must be detached before content scaling. Attempting to scale them leaves the whole selection unchanged and explains the requirement. This prevents partial scaling or unintended changes to their shared source. Responsive breakpoint overrides and arbitrary embedded HTML/CSS are not rewritten by this command.

`npm run test:manual-scale` verifies the contextual controls, rotated geometry, nested content, locked layers, dirty state, undo/redo and optional appearance scaling.
