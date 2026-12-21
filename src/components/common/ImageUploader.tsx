import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { storageService, type StorageBucket } from '../../services/storageService';

interface ImageUploaderProps {
  bucket: StorageBucket;
  folder: string;
  currentUrl?: string;
  label?: string;
  onUploaded: (result: { publicUrl: string; storagePath: string }) => void;
  onRemove?: () => void;
  aspectClass?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  bucket,
  folder,
  currentUrl,
  label = 'Upload Image',
  onUploaded,
  onRemove,
  aspectClass = 'h-44 w-full',
}) => {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [webcamOpen, setWebcamOpen] = useState(false);

  const handleFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    try {
      const result = await storageService.uploadImage(bucket, folder, pendingFile);
      onUploaded(result);
      toast.success('Image uploaded successfully');
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setPendingFile(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const clearPending = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPendingFile(null);
  };

  const openCamera = async () => {
    // On mobile touch devices, native capture="environment" provides the best UX;
    // on desktop browsers, open a live webcam modal if getUserMedia is available.
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile || !navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setWebcamOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      cameraInputRef.current?.click();
    }
  };

  const closeWebcam = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setWebcamOpen(false);
  };

  const captureFromWebcam = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPendingFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        closeWebcam();
      },
      'image/jpeg',
      0.9
    );
  };

  const displayUrl = previewUrl || currentUrl;

  return (
    <div className="space-y-3 w-full min-w-0">
      {label && <p className="text-sm font-medium text-[#26352B]">{label}</p>}

      <div
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed border-[#A47752]/40 bg-[#F1E8D5]/40 flex items-center justify-center max-w-full ${aspectClass}`}
      >
        {displayUrl ? (
          <>
            <img src={displayUrl} alt="Preview" className="h-full w-full object-contain p-2" />
            {previewUrl && (
              <span className="absolute top-2 left-2 rounded-full bg-amber-600 px-2.5 py-0.5 text-xs font-medium text-white shadow">
                Preview (Not uploaded yet)
              </span>
            )}
          </>
        ) : (
          <div className="text-center p-4 text-xs text-[#26352B]/60">
            <ImagePlus className="h-8 w-8 mx-auto mb-1.5 text-[#A47752]" />
            <p>Choose from gallery or capture a photo using camera</p>
          </div>
        )}
      </div>

      {/* Hidden inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChosen}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChosen}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => galleryInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#234B36]/25 bg-white px-3 py-2 text-xs font-medium text-[#234B36] hover:bg-[#DCE8D9]/50 transition"
        >
          <ImagePlus className="h-4 w-4" />
          Upload from Gallery
        </button>

        <button
          type="button"
          onClick={openCamera}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#A47752]/40 bg-white px-3 py-2 text-xs font-medium text-[#A47752] hover:bg-[#F1E8D5] transition"
        >
          <Camera className="h-4 w-4" />
          Capture from Camera
        </button>

        {pendingFile && (
          <>
            <button
              type="button"
              disabled={uploading}
              onClick={handleUpload}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#234B36] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1a3828] transition disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? 'Uploading...' : 'Confirm & Upload'}
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={clearPending}
              className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-600 hover:bg-gray-50"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          </>
        )}

        {!pendingFile && currentUrl && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>

      {/* Live Desktop Webcam Modal */}
      {webcamOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-display text-base font-semibold text-[#234B36]">
                Capture Product Photo
              </h4>
              <button
                type="button"
                onClick={closeWebcam}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-xl bg-black aspect-video object-cover"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeWebcam}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureFromWebcam}
                className="inline-flex items-center gap-2 rounded-xl bg-[#234B36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a3828]"
              >
                <Camera className="h-4 w-4" />
                Take Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
