import os
import zipfile
import json
import csv
import tempfile
import shutil
from pathlib import Path
from typing import List, Dict, Any
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.core.config import get_settings
from app.models import Export, ExportFormat, Project, ProjectMember, UserRole, Task, TaskStatus, Annotation, Class, Media, MediaType
from app.schemas import ExportCreate, ExportResponse, ExportFormat as SchemaExportFormat

router = APIRouter(prefix="/projects/{project_id}/exports", tags=["exports"])
settings = get_settings()


async def verify_export_access(project_id: int, user_id: int, db: AsyncSession):
    from app.models import ProjectMember
    result = await db.execute(
        select(ProjectMember)
        .where(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id, ProjectMember.role.in_([UserRole.OWNER, UserRole.ADMIN]))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Insufficient permissions")


@router.post("", response_model=ExportResponse, status_code=status.HTTP_201_CREATED)
async def create_export(
    project_id: int,
    export_data: ExportCreate,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    await verify_export_access(project_id, current_user.id, db)

    query = select(Task).where(Task.project_id == project_id)
    status_filter = export_data.filter_query.get("status")
    if status_filter:
        if isinstance(status_filter, list):
            query = query.where(Task.status.in_(status_filter))
        else:
            query = query.where(Task.status == status_filter)

    query = query.options(
        selectinload(Task.annotations).selectinload(Annotation.class_),
        selectinload(Task.media)
    )
    result = await db.execute(query)
    tasks = result.scalars().all()

    result = await db.execute(select(Class).where(Class.project_id == project_id).order_by(Class.order))
    classes = result.scalars().all()
    class_map = {c.id: c for c in classes}

    with tempfile.TemporaryDirectory() as tmpdir:
        tmpdir = Path(tmpdir)
        export_name = f"export_{project_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        if export_data.format == ExportFormat.YOLO:
            output_path = export_yolo(tmpdir, export_name, tasks, class_map)
        elif export_data.format == ExportFormat.COCO:
            output_path = export_coco(tmpdir, export_name, tasks, class_map)
        elif export_data.format == ExportFormat.VOC:
            output_path = export_voc(tmpdir, export_name, tasks, class_map)
        elif export_data.format == ExportFormat.CSV:
            output_path = export_csv(tmpdir, export_name, tasks, class_map)
        else:
            raise HTTPException(status_code=400, detail="Unsupported export format")

        exports_dir = settings.DATA_DIR / "exports"
        exports_dir.mkdir(parents=True, exist_ok=True)
        final_path = exports_dir / output_path.name
        shutil.copy2(output_path, final_path)

    export = Export(
        project_id=project_id,
        creator_id=current_user.id,
        format=export_data.format.value,
        filter_query=export_data.filter_query,
        file_path=str(final_path.relative_to(settings.DATA_DIR / "exports")),
        file_size=final_path.stat().st_size,
    )
    db.add(export)
    await db.commit()
    await db.refresh(export)
    return export


def export_yolo(tmpdir: Path, name: str, tasks, class_map) -> Path:
    import yaml
    images_dir = tmpdir / "images"
    labels_dir = tmpdir / "labels"
    images_dir.mkdir()
    labels_dir.mkdir()

    class_names = [class_map[cid].name for cid in sorted(class_map.keys())]
    class_id_to_idx = {cid: idx for idx, cid in enumerate(sorted(class_map.keys()))}

    for task in tasks:
        if task.status != TaskStatus.APPROVED:
            continue

        src = settings.DATA_DIR / "frames" / task.frame_path
        dst = images_dir / f"{task.id:08d}.jpg"
        if src.exists():
            shutil.copy2(src, dst)

        label_lines = []
        for ann in task.annotations:
            if ann.class_id not in class_id_to_idx:
                continue
            cls_idx = class_id_to_idx[ann.class_id]

            if ann.type == "box":
                data = ann.data
                cx, cy, w, h = data.get("cx", 0), data.get("cy", 0), data.get("w", 0), data.get("h", 0)
                label_lines.append(f"{cls_idx} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}")

        if label_lines:
            (labels_dir / f"{task.id:08d}.txt").write_text("\n".join(label_lines))

    data_yaml = {
        "path": ".",
        "train": "images",
        "val": "images",
        "names": {i: name for i, name in enumerate(class_names)},
    }
    (tmpdir / "data.yaml").write_text(yaml.dump(data_yaml))

    zip_path = tmpdir / f"{name}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for file in tmpdir.rglob("*"):
            if file.is_file() and file != zip_path:
                zf.write(file, file.relative_to(tmpdir))

    return zip_path


def export_coco(tmpdir: Path, name: str, tasks, class_map) -> Path:
    images = []
    annotations = []
    categories = []
    ann_id = 1

    class_names = [class_map[cid].name for cid in sorted(class_map.keys())]
    class_id_to_idx = {cid: idx for idx, cid in enumerate(sorted(class_map.keys()))}

    for cat_idx, cat_name in enumerate(class_names):
        categories.append({"id": cat_idx, "name": cat_name, "supercategory": "none"})

    for task in tasks:
        if task.status != TaskStatus.APPROVED:
            continue

        src = settings.DATA_DIR / "frames" / task.frame_path
        if not src.exists():
            continue

        from PIL import Image
        with Image.open(src) as im:
            width, height = im.size

        img_id = task.id
        images.append({
            "id": img_id,
            "file_name": f"{img_id:08d}.jpg",
            "width": width,
            "height": height,
        })

        shutil.copy2(src, tmpdir / f"{img_id:08d}.jpg")

        for ann in task.annotations:
            if ann.class_id not in class_id_to_idx:
                continue
            cls_idx = class_id_to_idx[ann.class_id]

            if ann.type == "box":
                data = ann.data
                cx, cy, w, h = data.get("cx", 0), data.get("cy", 0), data.get("w", 0), data.get("h", 0)
                x = (cx - w / 2) * width
                y = (cy - h / 2) * height
                bbox_w = w * width
                bbox_h = h * height

                annotations.append({
                    "id": ann_id,
                    "image_id": img_id,
                    "category_id": cls_idx,
                    "bbox": [x, y, bbox_w, bbox_h],
                    "area": bbox_w * bbox_h,
                    "iscrowd": 0,
                })
                ann_id += 1

    coco_data = {
        "images": images,
        "annotations": annotations,
        "categories": categories,
    }

    (tmpdir / "annotations.json").write_text(json.dumps(coco_data, indent=2))

    zip_path = tmpdir / f"{name}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for file in tmpdir.rglob("*"):
            if file.is_file() and file != zip_path:
                zf.write(file, file.relative_to(tmpdir))

    return zip_path


def export_voc(tmpdir: Path, name: str, tasks, class_map) -> Path:
    from xml.etree import ElementTree as ET
    from xml.dom import minidom

    annotations_dir = tmpdir / "Annotations"
    images_dir = tmpdir / "JPEGImages"
    annotations_dir.mkdir()
    images_dir.mkdir()

    class_names = [class_map[cid].name for cid in sorted(class_map.keys())]
    class_id_to_idx = {cid: idx for idx, cid in enumerate(sorted(class_map.keys()))}

    for task in tasks:
        if task.status != TaskStatus.APPROVED:
            continue

        src = settings.DATA_DIR / "frames" / task.frame_path
        if not src.exists():
            continue

        from PIL import Image
        with Image.open(src) as im:
            width, height = im.size

        img_filename = f"{task.id:08d}.jpg"
        shutil.copy2(src, images_dir / img_filename)

        root = ET.Element("annotation")
        ET.SubElement(root, "filename").text = img_filename
        size = ET.SubElement(root, "size")
        ET.SubElement(size, "width").text = str(width)
        ET.SubElement(size, "height").text = str(height)
        ET.SubElement(size, "depth").text = "3"

        for ann in task.annotations:
            if ann.class_id not in class_id_to_idx:
                continue
            cls_name = class_map[ann.class_id].name

            if ann.type == "box":
                data = ann.data
                cx, cy, w, h = data.get("cx", 0), data.get("cy", 0), data.get("w", 0), data.get("h", 0)
                xmin = int((cx - w / 2) * width)
                ymin = int((cy - h / 2) * height)
                xmax = int((cx + w / 2) * width)
                ymax = int((cy + h / 2) * height)

                obj = ET.SubElement(root, "object")
                ET.SubElement(obj, "name").text = cls_name
                ET.SubElement(obj, "pose").text = "Unspecified"
                ET.SubElement(obj, "truncated").text = "0"
                ET.SubElement(obj, "difficult").text = "0"
                bbox = ET.SubElement(obj, "bndbox")
                ET.SubElement(bbox, "xmin").text = str(xmin)
                ET.SubElement(bbox, "ymin").text = str(ymin)
                ET.SubElement(bbox, "xmax").text = str(xmax)
                ET.SubElement(bbox, "ymax").text = str(ymax)

        xml_str = minidom.parseString(ET.tostring(root)).toprettyxml(indent="  ")
        (annotations_dir / f"{task.id:08d}.xml").write_text(xml_str)

    zip_path = tmpdir / f"{name}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for file in tmpdir.rglob("*"):
            if file.is_file() and file != zip_path:
                zf.write(file, file.relative_to(tmpdir))

    return zip_path


def export_csv(tmpdir: Path, name: str, tasks, class_map) -> Path:
    csv_path = tmpdir / f"{name}.csv"

    class_names = {cid: class_map[cid].name for cid in class_map}

    with open(csv_path, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "task_id", "media_id", "frame_number", "frame_path",
            "annotation_id", "class_name", "type",
            "cx", "cy", "w", "h",
            "polygon_points", "keypoints",
            "attributes"
        ])

        for task in tasks:
            if task.status != TaskStatus.APPROVED:
                continue

            for ann in task.annotations:
                class_name = class_names.get(ann.class_id, "unknown")
                row = [
                    task.id, task.media_id, task.frame_number, task.frame_path,
                    ann.id, class_name, ann.type,
                    ann.data.get("cx", ""), ann.data.get("cy", ""), ann.data.get("w", ""), ann.data.get("h", ""),
                    json.dumps(ann.data.get("points", [])),
                    json.dumps(ann.data.get("keypoints", [])),
                    json.dumps(ann.attributes),
                ]
                writer.writerow(row)

    return csv_path


@router.get("", response_model=List[ExportResponse])
async def list_exports(
    project_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    await verify_export_access(project_id, current_user.id, db)

    result = await db.execute(
        select(Export).where(Export.project_id == project_id).order_by(Export.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{export_id}/download")
async def download_export(
    project_id: int,
    export_id: int,
    current_user = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    await verify_export_access(project_id, current_user.id, db)

    result = await db.execute(select(Export).where(Export.id == export_id, Export.project_id == project_id))
    export = result.scalar_one_or_none()
    if not export:
        raise HTTPException(status_code=404, detail="Export not found")

    file_path = settings.DATA_DIR / "exports" / export.file_path
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Export file not found")

    return FileResponse(
        path=file_path,
        filename=f"export_{export.format}_{export.id}.zip" if export.format != "csv" else f"export_{export.id}.csv",
        media_type="application/zip" if export.format != "csv" else "text/csv",
    )