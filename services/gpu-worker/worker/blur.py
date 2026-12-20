"""
Sløring før alt andet. Intet usløret billede gemmes eller sendes videre.

- EgoBlur (Meta, Apache 2.0): ansigter og nummerplader, også i fotos på væggene.
- RT-DETRv2 (Apache 2.0) finder personer og skærme; SAM 2.1 (Apache 2.0) giver personens præcise omrids.
"""
from __future__ import annotations

import cv2
import numpy as np

DETR_ID = "PekingU/rtdetr_v2_r18vd"
SAM_ID = "facebook/sam2.1-hiera-large"
# COCO-klasser, der sløres helt (personer) eller som rektangel (skærme kan vise personlige ting)
PERSON = {"person"}
SCREENS = {"tv", "laptop", "cell phone"}


def scale_box(box: list[float], w: int, h: int, scale: float = 1.15) -> tuple[int, int, int, int]:
    x1, y1, x2, y2 = box
    cx, cy, bw, bh = (x1 + x2) / 2, (y1 + y2) / 2, (x2 - x1) * scale, (y2 - y1) * scale
    return (max(0, int(cx - bw / 2)), max(0, int(cy - bh / 2)), min(w, int(cx + bw / 2)), min(h, int(cy + bh / 2)))


def blur_mask(img: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Slører de pixel, hvor mask er sand; kraftig nok til at ansigter ikke kan genkendes."""
    if not mask.any():
        return img
    k = max(31, (min(img.shape[:2]) // 8) | 1)
    blurred = cv2.GaussianBlur(cv2.resize(img, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), (k // 4 | 1, k // 4 | 1), 0)
    blurred = cv2.resize(blurred, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_LINEAR)
    soft = cv2.GaussianBlur(mask.astype(np.float32), (15, 15), 0)[..., None]
    soft = np.maximum(soft, mask[..., None].astype(np.float32))
    return (img * (1 - soft) + blurred * soft).astype(np.uint8)


def ellipse_mask(shape: tuple[int, int], boxes: list[tuple[int, int, int, int]]) -> np.ndarray:
    m = np.zeros(shape, np.uint8)
    for x1, y1, x2, y2 in boxes:
        cv2.ellipse(m, ((x1 + x2) // 2, (y1 + y2) // 2), (max(1, (x2 - x1) // 2), max(1, (y2 - y1) // 2)), 0, 0, 360, 1, -1)
    return m.astype(bool)


def box_mask(shape: tuple[int, int], boxes: list[tuple[int, int, int, int]]) -> np.ndarray:
    m = np.zeros(shape, bool)
    for x1, y1, x2, y2 in boxes:
        m[y1:y2, x1:x2] = True
    return m


class Blurrer:
    """Indlæser modellerne én gang. Uden EgoBlur-filer sløres kun personer og skærme (det står i /health)."""

    def __init__(self, face_path: str | None, lp_path: str | None, device: str = "cuda"):
        import torch
        from transformers import RTDetrImageProcessor, RTDetrV2ForObjectDetection, Sam2Model, Sam2Processor

        self.torch = torch
        self.device = device
        self.face = torch.jit.load(face_path, map_location="cpu").to(device).eval() if face_path else None
        self.lp = torch.jit.load(lp_path, map_location="cpu").to(device).eval() if lp_path else None
        self.detr_proc = RTDetrImageProcessor.from_pretrained(DETR_ID)
        self.detr = RTDetrV2ForObjectDetection.from_pretrained(DETR_ID).to(device).eval()
        self.sam_proc = Sam2Processor.from_pretrained(SAM_ID)
        self.sam = Sam2Model.from_pretrained(SAM_ID).to(device).eval()

    @property
    def has_faces(self) -> bool:
        return self.face is not None

    def _egoblur(self, det, rgb: np.ndarray, threshold: float) -> list[tuple[int, int, int, int]]:
        import torchvision

        bgr = np.ascontiguousarray(rgb[..., ::-1].transpose(2, 0, 1))
        with self.torch.no_grad():
            boxes, _, scores, _ = det(self.torch.from_numpy(bgr).to(self.device))
        keep = torchvision.ops.nms(boxes, scores, 0.3)
        boxes, scores = boxes[keep].cpu().numpy(), scores[keep].cpu().numpy()
        h, w = rgb.shape[:2]
        # lav tærskel: hellere sløre en gang for meget end at overse et ansigt
        return [scale_box(b.tolist(), w, h) for b, s in zip(boxes, scores) if s >= threshold]

    def __call__(self, rgb: np.ndarray) -> tuple[np.ndarray, dict]:
        h, w = rgb.shape[:2]
        torch = self.torch
        stats = {"faces": 0, "plates": 0, "people": 0, "screens": 0}
        mask = np.zeros((h, w), bool)

        if self.face is not None:
            boxes = self._egoblur(self.face, rgb, 0.5)
            stats["faces"] = len(boxes)
            mask |= ellipse_mask((h, w), boxes)
        if self.lp is not None:
            boxes = self._egoblur(self.lp, rgb, 0.5)
            stats["plates"] = len(boxes)
            mask |= box_mask((h, w), boxes)

        inputs = self.detr_proc(images=rgb, return_tensors="pt").to(self.device)
        with torch.no_grad():
            out = self.detr(**inputs)
        res = self.detr_proc.post_process_object_detection(out, target_sizes=torch.tensor([(h, w)]), threshold=0.35)[0]
        people, screens = [], []
        for score, label, box in zip(res["scores"], res["labels"], res["boxes"]):
            name = self.detr.config.id2label[int(label)]
            b = scale_box(box.tolist(), w, h, 1.1)
            if name in PERSON:
                people.append(b)
            elif name in SCREENS:
                screens.append(b)
        stats["people"], stats["screens"] = len(people), len(screens)
        mask |= box_mask((h, w), screens)

        if people:
            try:
                sam_in = self.sam_proc(images=rgb, input_boxes=[[list(map(float, b)) for b in people]], return_tensors="pt").to(self.device)
                with torch.no_grad():
                    sam_out = self.sam(**sam_in, multimask_output=False)
                masks = self.sam_proc.post_process_masks(sam_out.pred_masks.cpu(), sam_in["original_sizes"])[0]
                person_mask = masks.reshape(-1, h, w).any(dim=0).numpy()
                # lidt større end personen, så kanter og hår også sløres
                mask |= cv2.dilate(person_mask.astype(np.uint8), np.ones((15, 15), np.uint8)).astype(bool)
            except Exception:  # noqa: BLE001 - hellere for meget sløring end en fejl
                mask |= box_mask((h, w), people)

        return blur_mask(rgb, mask), stats
