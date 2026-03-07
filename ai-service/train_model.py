"""
Training Script for Skin Analysis Model
========================================

This script loads labeled skin image datasets, performs preprocessing,
trains a TensorFlow model, and saves the resulting weights to disk.

In a real workflow you'd point at a large dataset, perform augmentation,
and possibly use transfer learning from a pretrained network.

Run with:
    python train_model.py --data_dir PATH/TO/DATA --output model/skin_model.h5

"""

import argparse
import os
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator


def build_model(input_shape=(224, 224, 3), num_classes=10):
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=input_shape),
        tf.keras.layers.Conv2D(32, (3, 3), activation='relu'),
        tf.keras.layers.MaxPooling2D((2, 2)),
        tf.keras.layers.Conv2D(64, (3, 3), activation='relu'),
        tf.keras.layers.MaxPooling2D((2, 2)),
        tf.keras.layers.Conv2D(128, (3, 3), activation='relu'),
        tf.keras.layers.Flatten(),
        tf.keras.layers.Dense(128, activation='relu'),
        tf.keras.layers.Dropout(0.5),
        tf.keras.layers.Dense(num_classes, activation='softmax')
    ])
    model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
    return model


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Train skin analysis model')
    parser.add_argument('--data_dir', required=True, help='Directory with training images organized by class')
    parser.add_argument('--output', default='model/skin_model.h5', help='Path to save trained model')
    parser.add_argument('--img_size', type=int, default=224)
    parser.add_argument('--batch_size', type=int, default=32)
    parser.add_argument('--epochs', type=int, default=10)
    args = parser.parse_args()

    datagen = ImageDataGenerator(rescale=1./255, validation_split=0.2)
    train_gen = datagen.flow_from_directory(
        args.data_dir,
        target_size=(args.img_size, args.img_size),
        batch_size=args.batch_size,
        class_mode='categorical',
        subset='training'
    )
    val_gen = datagen.flow_from_directory(
        args.data_dir,
        target_size=(args.img_size, args.img_size),
        batch_size=args.batch_size,
        class_mode='categorical',
        subset='validation'
    )

    num_classes = train_gen.num_classes
    model = build_model(input_shape=(args.img_size, args.img_size, 3), num_classes=num_classes)
    model.summary()

    model.fit(
        train_gen,
        validation_data=val_gen,
        epochs=args.epochs
    )

    os.makedirs(os.path.dirname(args.output), exist_ok=True)
    model.save(args.output)
    print(f"Model saved to {args.output}")