# PhotoLab inside Megstudio and Webworks

Megstudio: select an image and choose **Edit photo · PhotoLab** in its properties, or use **Edit in PhotoLab** from the image context menu.

Webworks: right-click an image and choose **Edit in PhotoLab**.

PhotoLab opens over the current layout. Use **Select area** to draw a rectangle or lasso with an animated selection outline. Replace, add, subtract, invert, deselect, and feather controls define the affected pixels. Shift adds and Alt subtracts while drawing. Zoom supports small or detailed areas. Exposure and saturation preview inside the selection; **Erase selected** changes its transparency. Undo/redo are available inside the selected-area editor.

Choose **Apply photo** to return the edited pixels to the embedded PhotoLab workspace, then **Apply to layout** to update the host image. The host's undo restores the previous image. Cancel leaves the host image unchanged. Embedded edits use a separate PhotoLab draft so cancelling does not overwrite a previously linked PhotoLab document; cancelled drafts are moved to trash through the existing file API.

The embedded workspace uses the existing authenticated file and asset APIs. Images returned to a layout are stored as library assets, rather than large inline image strings. The message bridge checks the sender window, origin, editor session, photo file, host file, and target image before applying a result. The host also checks that the original image has not changed while PhotoLab was open.

Selected-area editing currently supports still images up to 16 megapixels. Pixel edits are committed as PNG assets; edit history is available during the session, but selection masks are not saved as independent adjustment layers. Remote images must allow canvas access or be uploaded to the library first. Existing video handoffs retain their previous workflow.

Checks:

```sh
npm run test:photolab-selection
npm run test:photolab-embedded
```

The browser suite runs both real host editors against an isolated file/asset API. It checks cancel, rectangle/lasso selection, add/subtract, animation, exact outside pixels, local undo/redo, applying back to both hosts, and host undo. It uses installed system Chromium when available, or Playwright's browser; `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` selects an explicit executable. `PHOTOLAB_SCREENSHOT` captures the selected-area editor.
