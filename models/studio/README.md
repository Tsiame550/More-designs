# Local subject-selection model

U²-NetP ONNX weights for private, browser-side salient foreground segmentation.

- Authors: Xuebin Qin et al., U²-Net (https://github.com/xuebinqin/U-2-Net)
- Upstream license: Apache-2.0, reproduced in LICENSE-U2NET.txt
- ONNX conversion/distribution: https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx
- SHA-256: 309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8

The original weights are unmodified. Studio runs 320×320 CPU/WASM inference in a worker and refines the alpha mask against source luminance at up to 1024 pixels. A salient-subject model does not guarantee perfect hair/fabric edges or select each person separately; users can correct the mask with brushes. No image is uploaded to a third-party service. The ONNX runtime is MIT licensed and loaded lazily from the installed onnxruntime-web dependency.
