#!/usr/bin/env python3
"""
Entity Extraction Model Training Script
Fine-tunes a transformer model for named entity recognition
"""

import argparse
import json
import os
from pathlib import Path
from typing import Dict, List, Tuple

import torch
from datasets import Dataset, DatasetDict, load_dataset
from transformers import (
    AutoModelForTokenClassification,
    AutoTokenizer,
    DataCollatorForTokenClassification,
    Trainer,
    TrainingArguments,
)
from seqeval.metrics import classification_report, f1_score, precision_score, recall_score
import numpy as np
from loguru import logger

# Entity labels
ENTITY_LABELS = [
    "O",  # Outside
    "B-PERSON",
    "I-PERSON",
    "B-ORGANIZATION",
    "I-ORGANIZATION",
    "B-LOCATION",
    "I-LOCATION",
    "B-EVENT",
    "I-EVENT",
    "B-POLICY",
    "I-POLICY",
    "B-DATE",
    "I-DATE",
    "B-TOPIC",
    "I-TOPIC",
    "B-MONEY",
    "I-MONEY",
    "B-LAW",
    "I-LAW",
    "B-POSITION",
    "I-POSITION",
]

label2id = {label: idx for idx, label in enumerate(ENTITY_LABELS)}
id2label = {idx: label for idx, label in enumerate(ENTITY_LABELS)}


def load_training_data(data_path: str) -> DatasetDict:
    """Load and prepare training data"""
    logger.info(f"Loading data from {data_path}")

    # If data_path is a directory containing JSONL files
    if os.path.isdir(data_path):
        train_file = os.path.join(data_path, "train.jsonl")
        val_file = os.path.join(data_path, "val.jsonl")
        test_file = os.path.join(data_path, "test.jsonl")

        if all(os.path.exists(f) for f in [train_file, val_file, test_file]):
            dataset = load_dataset(
                "json",
                data_files={"train": train_file, "validation": val_file, "test": test_file},
            )
        else:
            logger.error("Required data files (train.jsonl, val.jsonl, test.jsonl) not found")
            raise FileNotFoundError("Training data files missing")
    else:
        # Load from a single file and split
        dataset = load_dataset("json", data_files=data_path)
        dataset = dataset["train"].train_test_split(test_size=0.2)
        test_valid = dataset["test"].train_test_split(test_size=0.5)
        dataset = DatasetDict(
            {"train": dataset["train"], "validation": test_valid["train"], "test": test_valid["test"]}
        )

    logger.info(f"Dataset loaded: {dataset}")
    return dataset


def tokenize_and_align_labels(examples: Dict, tokenizer, label_all_tokens: bool = True):
    """Tokenize text and align labels with tokens"""
    tokenized_inputs = tokenizer(
        examples["tokens"], truncation=True, is_split_into_words=True
    )

    labels = []
    for i, label in enumerate(examples["ner_tags"]):
        word_ids = tokenized_inputs.word_ids(batch_index=i)
        previous_word_idx = None
        label_ids = []

        for word_idx in word_ids:
            if word_idx is None:
                label_ids.append(-100)
            elif word_idx != previous_word_idx:
                label_ids.append(label[word_idx])
            else:
                label_ids.append(label[word_idx] if label_all_tokens else -100)
            previous_word_idx = word_idx

        labels.append(label_ids)

    tokenized_inputs["labels"] = labels
    return tokenized_inputs


def compute_metrics(eval_pred):
    """Compute evaluation metrics"""
    predictions, labels = eval_pred
    predictions = np.argmax(predictions, axis=2)

    # Remove ignored index (special tokens)
    true_predictions = [
        [id2label[p] for (p, l) in zip(prediction, label) if l != -100]
        for prediction, label in zip(predictions, labels)
    ]
    true_labels = [
        [id2label[l] for (p, l) in zip(prediction, label) if l != -100]
        for prediction, label in zip(predictions, labels)
    ]

    results = {
        "precision": precision_score(true_labels, true_predictions),
        "recall": recall_score(true_labels, true_predictions),
        "f1": f1_score(true_labels, true_predictions),
    }

    return results


def train_model(
    model_name: str,
    data_path: str,
    output_dir: str,
    epochs: int,
    batch_size: int,
    learning_rate: float,
    warmup_steps: int,
):
    """Main training function"""
    logger.info(f"Starting training with model: {model_name}")

    # Load tokenizer and model
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForTokenClassification.from_pretrained(
        model_name, num_labels=len(ENTITY_LABELS), id2label=id2label, label2id=label2id
    )

    # Load and prepare dataset
    dataset = load_training_data(data_path)
    tokenized_dataset = dataset.map(
        lambda examples: tokenize_and_align_labels(examples, tokenizer),
        batched=True,
    )

    # Data collator
    data_collator = DataCollatorForTokenClassification(tokenizer)

    # Training arguments
    training_args = TrainingArguments(
        output_dir=output_dir,
        evaluation_strategy="epoch",
        save_strategy="epoch",
        learning_rate=learning_rate,
        per_device_train_batch_size=batch_size,
        per_device_eval_batch_size=batch_size,
        num_train_epochs=epochs,
        weight_decay=0.01,
        warmup_steps=warmup_steps,
        logging_dir=os.path.join(output_dir, "logs"),
        logging_steps=100,
        load_best_model_at_end=True,
        metric_for_best_model="f1",
        push_to_hub=False,
        save_total_limit=2,
        fp16=torch.cuda.is_available(),
    )

    # Initialize trainer
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_dataset["train"],
        eval_dataset=tokenized_dataset["validation"],
        tokenizer=tokenizer,
        data_collator=data_collator,
        compute_metrics=compute_metrics,
    )

    # Train model
    logger.info("Starting training...")
    trainer.train()

    # Evaluate on test set
    logger.info("Evaluating on test set...")
    test_results = trainer.evaluate(tokenized_dataset["test"])
    logger.info(f"Test results: {test_results}")

    # Save model
    logger.info(f"Saving model to {output_dir}")
    trainer.save_model(output_dir)
    tokenizer.save_pretrained(output_dir)

    # Save label mappings
    with open(os.path.join(output_dir, "label_mappings.json"), "w") as f:
        json.dump({"id2label": id2label, "label2id": label2id}, f)

    logger.info("Training completed successfully!")
    return test_results


def main():
    parser = argparse.ArgumentParser(description="Train entity extraction model")
    parser.add_argument(
        "--model",
        type=str,
        default="bert-base-uncased",
        help="Base model to fine-tune",
    )
    parser.add_argument(
        "--data", type=str, required=True, help="Path to training data"
    )
    parser.add_argument(
        "--output",
        type=str,
        default="./models/entity-extractor",
        help="Output directory for model",
    )
    parser.add_argument("--epochs", type=int, default=10, help="Number of epochs")
    parser.add_argument("--batch-size", type=int, default=32, help="Batch size")
    parser.add_argument(
        "--learning-rate", type=float, default=5e-5, help="Learning rate"
    )
    parser.add_argument("--warmup-steps", type=int, default=500, help="Warmup steps")

    args = parser.parse_args()

    # Create output directory
    os.makedirs(args.output, exist_ok=True)

    # Train model
    train_model(
        model_name=args.model,
        data_path=args.data,
        output_dir=args.output,
        epochs=args.epochs,
        batch_size=args.batch_size,
        learning_rate=args.learning_rate,
        warmup_steps=args.warmup_steps,
    )


if __name__ == "__main__":
    main()
