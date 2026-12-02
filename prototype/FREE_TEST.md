# Free experimental video test — not a product

A free candidate has been identified: a public third-party Hugging Face Space running Wan 2.2 on ZeroGPU. The public Space configuration advertises `/generate` and the input order used by `free_demo.py`. As of inspection on 2026-12-02 its page was reachable, but **no inference was run**. We do not know whether it produces a video successfully, whether it allows commercial resale, its retention policy, or whether it remains available. It belongs to a third party and is not infrastructure we control.

Only test with the bundled fictional image; do not upload real people, customer material, or secrets. The user must explicitly accept third-party transfer. Public demo data handling is unknown. The free quota is limited, queues and errors are possible, and the Space may be removed or change. No fees have been approved; do not use paid plans, overage, or alternate paid endpoints. A free research/demo service is not a dependable, commercially cleared service for Capafy customers.

This sandbox cannot reach Hugging Face from executable code and has no GPU, so live generation is blocked here. On a machine that can reach it, the optional test is:

```sh
python3 -m pip install gradio_client
python3 prototype/free_demo.py --image examples/fictional-character.jpg \
  --prompt 'A fictional 3D character runs along a neon-lit street, smooth cinematic camera tracking.' \
  --fictional-subject --approve-third-party-transfer
```

This asks the Space to generate and download `free-demo.mp4`; it doesn't promise a result. Its output is 480×832 and 49 frames at a declared 16 fps per the Space's source; actual result not yet measured. Record failures or review the produced file before drawing conclusions. Mock tests never perform live inference.

Hugging Face's official documentation describes free ZeroGPU access with limited daily quota and queues, and eligibility rules for hosting your own Space. The WAN repository describes an Apache 2.0 model licence, but this does not grant commercial rights to a third-party Space's service, inputs, or output.

Sources: https://huggingface.co/spaces/Gojoosama/wan22-i2v ; https://huggingface.co/docs/hub/spaces-zerogpu ; https://github.com/Wan-Video/Wan2.2
