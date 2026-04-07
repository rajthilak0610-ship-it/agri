import os
import shutil
import random
import yaml
from pathlib import Path

# --- CONFIGURATION ---
SOURCE_DIR = r"C:/Users/rajth/OneDrive/Desktop/archive/PlantVillage"
OUTPUT_DIR = "dataset"
TRAIN_SPLIT = 0.8
IMG_EXTENSIONS = ('.jpg', '.png', '.jpeg')

def setup_directories():
    """Create YOLOv8 directory structure."""
    dirs = [
        os.path.join(OUTPUT_DIR, "images", "train"),
        os.path.join(OUTPUT_DIR, "images", "val"),
        os.path.join(OUTPUT_DIR, "labels", "train"),
        os.path.join(OUTPUT_DIR, "labels", "val"),
    ]
    for d in dirs:
        os.makedirs(d, exist_ok=True)
    return dirs

def convert_dataset():
    print(f"--- Dataset Conversion Started ---")
    print(f"Source: {SOURCE_DIR}")
    print(f"Output: {OUTPUT_DIR}\n")

    if not os.path.exists(SOURCE_DIR):
        print(f"Error: Source directory {SOURCE_DIR} not found.")
        return

    setup_directories()

    # 1. Get classes (subfolders)
    classes = [d for d in os.listdir(SOURCE_DIR) if os.path.isdir(os.path.join(SOURCE_DIR, d))]
    classes.sort()
    
    num_classes = len(classes)
    class_map = {name: i for i, name in enumerate(classes)}
    
    print(f"Found {num_classes} classes: {classes}")

    total_images = 0
    train_count = 0
    val_count = 0

    # 2. Process each class
    for class_name in classes:
        class_id = class_map[class_name]
        class_path = os.path.join(SOURCE_DIR, class_name)
        
        # Get all images in the folder
        images = [f for f in os.listdir(class_path) if f.lower().endswith(IMG_EXTENSIONS)]
        random.shuffle(images)
        
        split_idx = int(len(images) * TRAIN_SPLIT)
        train_images = images[:split_idx]
        val_images = images[split_idx:]
        
        # Process Images
        for img_list, subset in [(train_images, "train"), (val_images, "val")]:
            for img_name in img_list:
                src_img_path = os.path.join(class_path, img_name)
                
                # New filename to avoid collisions across classes
                new_img_name = f"{class_name}_{img_name}"
                dst_img_path = os.path.join(OUTPUT_DIR, "images", subset, new_img_name)
                
                # Label path
                label_name = os.path.splitext(new_img_name)[0] + ".txt"
                dst_label_path = os.path.join(OUTPUT_DIR, "labels", subset, label_name)
                
                try:
                    # Copy Image
                    shutil.copy2(src_img_path, dst_img_path)
                    
                    # Create Label (Entire image as bounding box: class_id x_center y_center width height)
                    with open(dst_label_path, "w") as f:
                        f.write(f"{class_id} 0.5 0.5 1.0 1.0")
                    
                    if subset == "train":
                        train_count += 1
                    else:
                        val_count += 1
                    total_images += 1
                    
                except Exception as e:
                    print(f"Error processing {src_img_path}: {e}")

    # 3. Create data.yaml
    data_yaml = {
        'train': os.path.join(OUTPUT_DIR, "images", "train"),
        'val': os.path.join(OUTPUT_DIR, "images", "val"),
        'nc': num_classes,
        'names': classes
    }

    with open(os.path.join(OUTPUT_DIR, "data.yaml"), 'w') as f:
        yaml.dump(data_yaml, f, default_flow_style=False)

    print(f"\n--- Conversion Complete ---")
    print(f"Total images processed: {total_images}")
    print(f"Train split: {train_count}")
    print(f"Val split: {val_count}")
    print(f"Mapping saved to {os.path.join(OUTPUT_DIR, 'data.yaml')}")

if __name__ == "__main__":
    convert_dataset()
