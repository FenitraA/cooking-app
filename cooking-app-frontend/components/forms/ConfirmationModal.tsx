
"use client";

import { Modal, ModalBody } from "flowbite-react";
import { X } from "lucide-react";
import { ReactNode } from "react";

type ConfirmationModalProps = {
  open: boolean;
  title: string;
  message: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
  loadingLabel?: string;
  variant?: "danger" | "primary";
};

export default function ConfirmationModal({
  open,
  title,
  message,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onCancel,
  onConfirm,
  loading = false,
  loadingLabel = "Loading...",
  variant = "primary",
}: ConfirmationModalProps) {
  if (!open) return null;

  const confirmStyle =
    variant === "danger"
      ? "bg-custom-button-red hover:bg-custom-button-red/80"
      : "bg-custom-validation-green hover:bg-custom-validation-green/80";

  return (
    <Modal size="2xl" show={open} onClose={onCancel}>
      <ModalBody className="bg-custom-dark-blue border border-custom-sand-dune">
        <div className="flex text-xl text-custom-sand-dune flex-row justify-between w-full mb-3 pb-3 border-b border-custom-sand-dune">
          <h2>{title}</h2>

          <button
            className="flex justify-center items-center cursor-pointer h-6 w-6 border border-custom-sand-dune rounded-full text-custom-sand-dune hover:bg-custom-sand-dune/20"
            onClick={onCancel}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-sm text-gray-300 mb-5">{message}</p>

        {children && (
          <div className="mb-5">
            {children}
          </div>
        )}

        <div className="flex flex-row justify-end gap-6">
          <button
            onClick={onCancel}
            className="h-10 w-36 px-3 py-1.5 rounded-md text-gray-200 text-sm bg-white/20 hover:bg-gray-800 cursor-pointer"
          >
            {cancelLabel}
          </button>

          <button
            onClick={onConfirm}
            disabled={loading}
            className={`h-10 w-36 px-3 py-1.5 rounded-md text-sm text-white disabled:opacity-50 cursor-pointer ${confirmStyle}`}
          >
            {loading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </ModalBody>
    </Modal>
  );
}
