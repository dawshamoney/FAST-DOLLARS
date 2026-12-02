# Real-video experiment (NOT launch-ready)

A narrow, owner-operated test of Replicate's `wan-video/wan-2.2-i2v-fast` image-to-video API. It sends a local image (JPEG/PNG under 1 MiB) and motion prompt to Replicate, then polls for an actual video URL. The source does not generate video itself. This is a developer prototype: no customer UI, no billing protection, no public-figure detection, no real consent verification, no moderation workflow, no automatic deletion, and no Capafy integration. Use fictional characters only. Do not deploy or sell it.

## Test status

The automated tests use a mocked provider; they **do not generate a real video** or prove remote API compatibility. The current development sandbox has no GPU and its outbound network is limited to approved hosts, which do not include Replicate. A real call needs a network that can reach Replicate, a Replicate account, securely configured `REPLICATE_API_TOKEN`, and any required billing/credit. Pricing, retention, model behavior, commercial terms and output availability may change: check the model page before use. Do not paste tokens into chat, code, git, or command history.

## Prepare a real run elsewhere

1. Review current [model](https://replicate.com/wan-video/wan-2.2-i2v-fast) and [pricing](https://replicate.com/pricing), privacy and model terms. Any run may be billed; even a timeout may leave a job running. Don't run without explicit budget approval.
2. Configure `REPLICATE_API_TOKEN` using the host's secret manager or a protected environment (not a committed file). Use Python 3.9+.
3. Run with the fictional test asset:

```sh
python3 prototype/generate.py \
  --image examples/fictional-character.jpg \
  --prompt 'A fictional adult character runs through a neon-lit Dubai street at night. Smooth cinematic tracking shot, reflections on wet pavement, original stylized 3D animation.' \
  --fictional-subject --approve-provider-and-cost
```

The flags attest that the subject is fictional and approve transfer of the image and prompt to Replicate plus any charges. The tool does not independently verify the attestation. It prints a job ID and, on success, a video URL. A URL can expire. If it times out or the connection is interrupted, check the provider dashboard and job ID before retrying to avoid duplicate costs. Never use an actual person's photo in this prototype.

## Run mock tests locally

```sh
python3 -m unittest discover -s tests -p 'test_*.py' -v
```

For real people, a later product needs proper consent, abuse prevention, privacy, access control and verified provider terms before any launch. A provider safety filter alone is insufficient.
