// Client card: adapt the homepage portrait layout to private physician records and actions.
"use client";
import Image from "next/image";
import { useState } from "react";
import FeatureIcon from "@/components/home/FeatureIcon";
import { CLINICAL_COPY as c } from "@/config/clinical";
import { PHYSICIAN_FORM as copy } from "@/config/clinical-form";
import PhysicianSettings from "@/features/physicians/PhysicianSettings";
import { physicianBookingStatus, type PhysicianOperation } from "@/features/physicians/lifecycle";
import { physicianName } from "@/lib/physician-name";
import type { Physician } from "@/types/clinical";

export default function PhysicianCard({ physician, canManage, onEdit, onChanged }: {
  physician: Physician;
  canManage: boolean;
  onEdit?: () => void;
  onChanged: (physician: Physician, operation: PhysicianOperation) => void;
}) {
  const { photo, specialties, email, phone, published } = physician;
  const booking = physicianBookingStatus(physician);
  const [unavailablePhoto, setUnavailablePhoto] = useState("");

  return (
    <article className="physician-record">
      <div className="physician-record-portrait">
        {photo && photo !== unavailablePhoto ? (
          <Image src={photo} alt="" width={360} height={360} unoptimized referrerPolicy="no-referrer"
            onError={() => setUnavailablePhoto(photo)} />
        ) : (
          <div className="physician-record-placeholder">
            <FeatureIcon kind="person" />
            <span>{photo ? copy.photoUnavailable : copy.photoEmpty}</span>
          </div>
        )}
      </div>
      <div className="physician-record-content">
        <div>
          <h2 className="physician-record-name">{physicianName(physician)}</h2>
          {specialties && <p className="physician-record-specialties">{specialties}</p>}
        </div>
        {(email || phone) && (
          <p className="physician-record-contact">
            {email && <span>{email}</span>}
            {phone && <span>{phone}</span>}
          </p>
        )}
        <div className="physician-record-statuses">
          <span data-enabled={published}>{published ? copy.visible : copy.hidden}</span>
          <span data-enabled={booking.enabled}>{booking.label}</span>
        </div>
        {(onEdit || canManage) && (
          <div className="physician-record-actions">
            {onEdit && <button type="button" data-intent="primary" onClick={onEdit}>{c.edit}</button>}
            {canManage && <PhysicianSettings physician={physician} onChanged={onChanged} />}
          </div>
        )}
      </div>
    </article>
  );
}
