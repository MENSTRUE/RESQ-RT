def run_image_inference(
    image_bytes: bytes,
    seq_id: int = 1,
    priority: str = "PRIO_CRITICAL",
    ckpt_path: Optional[Path] = None,
) -> dict:
    from io import BytesIO
    import numpy as np
    from PIL import Image

    target_ckpt = ckpt_path or DEFAULT_CKPT
    img_size = 128
    if target_ckpt.exists() and HAS_TORCH:
        ckpt = torch.load(target_ckpt, map_location="cpu", weights_only=False)
        img_size = int(ckpt.get("img_size") or 128)

    img = Image.open(BytesIO(image_bytes)).convert("RGB").resize((img_size, img_size))
    arr = np.asarray(img, dtype=np.float32) / 255.0  # (H, W, 3) dalam rentang 0-1
    arr = np.transpose(arr, (2, 0, 1))               # (3, H, W)
    tensor_in = arr[None, ...]                       # (1, 3, H, W)

    result = run_tensor_inference(
        seq_id=seq_id,
        priority=priority,
        tensor_input=tensor_in,
        ckpt_path=target_ckpt,
    )
    result["model_source"] = "kaggle_resq_rt_best_pt_image"
    return result