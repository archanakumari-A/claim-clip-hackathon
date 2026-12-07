# Reference projects

These repositories are references; no source code from them is copied into the application. The browser downloads the COCO-SSD pretrained vehicle detector. Check upstream licenses and model/data terms before production use.

| Project | License observed | Potential later reference |
| --- | --- | --- |
| [Pipecat](https://github.com/pipecat-ai/pipecat) | BSD-2-Clause | Voice pipeline and Sarvam integration. |
| [Vision-Agents](https://github.com/GetStream/Vision-Agents) | Apache-2.0 | Video/voice agent architecture; current README describes a Go rewrite. |
| [LiveKit Agents](https://github.com/livekit/agents) | Apache-2.0 | Turn-taking and vision examples, not a runtime dependency. |
| [InsureAutoAI](https://github.com/Kamraanmulani/InsureAutoAI) | MIT | Walk-around frame selection and analysis design. |
| [Vehicle Damage Inspector](https://github.com/Ronak021/vehicle-damage-inspector) | MIT repository | `models/car_damage_best.pt` exists, but its README and `data.yaml` identify CarDD as its training data. The existing reference clone contains the weights; they are not used or deployed due to the explicit CarDD restriction. |
| [A.I.-AutoInspector](https://github.com/Divyeshpratap/A.I.-AutoInspector) | MIT | Estimate equation structure. |
| [Car damage and parts segmentation](https://github.com/Tarpit59/car-damage-and-parts-segmentation) | No root license found | Concept only; do not copy code or weights without permission. |
| [RF-DETR](https://github.com/roboflow/rf-detr) | Apache-2.0 | Possible future detector research, outside this milestone. |
| [CarDD](https://github.com/CarDD-USTC/CarDD-USTC.github.io) | No root license found; dataset has separate restrictions | Category names only. Do not train or ship using CarDD. |
| [CarInspectionDamage](https://github.com/christopherohit/CarInspectionDamage) | No GitHub licence declared | Ideas only; no code or weights used. |
| [walkaround-inspector](https://github.com/aarnavshah12/walkaround-inspector) | No GitHub licence declared | Repository exists; ideas only, no code or weights used. |

The browser frame checks independently implement Laplacian variance and an average-hash distance, analogous to the blur rejection and duplicate selection ideas in InsureAutoAI; no upstream source was copied. Frames are sampled at most once per second and sorted by sharpness; detection-based salience is not implemented. The placeholder parts-plus-labour range is a demonstration rule, not a copy of A.I.-AutoInspector's area/age/value equation. Roboflow's reflection-check tutorial was reviewed, but no cross-frame damage tracking or reflection check is implemented.

The live vehicle detector uses [TensorFlow.js models COCO-SSD](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd), Apache-2.0, with pretrained COCO weights downloaded at runtime; no damage weights are used. The COCO vehicle detector is not a damage or car-parts detector. Car artwork is original CC0 line art informed by [FreeSVG #196564](https://freesvg.org/green-sedan-car-top-view), itself labelled CC0.
