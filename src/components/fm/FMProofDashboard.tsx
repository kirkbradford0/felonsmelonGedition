"use client";

import { useState } from "react";
import { FMMetaPill } from "./FMProductPrimitives";

interface VerificationRecord {
  id: string;
  type: "employment" | "income" | "housing" | "education" | "milestone" | "custom";
  title: string;
  issuer?: string;
  dateIssued: string;
  expiryDate?: string;
  verificationStatus: "verified" | "pending" | "expired";
  description: string;
  url?: string;
}

interface ProofPacket {
  id: string;
  name: string;
  type: "support-letter" | "employment-packet" | "housing-packet" | "custom";
  createdAt: string;
  lastModified: string;
  recipient?: string;
  status: "draft" | "ready" | "sent" | "accepted";
  itemsIncluded: string[];
}

interface FMProofDashboardProps {
  records?: VerificationRecord[];
  packets?: ProofPacket[];
}

export default function FMProofDashboard({
  records,
  packets,
}: FMProofDashboardProps) {
  const [selectedRecord, setSelectedRecord] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"records" | "packets">("records");

  const defaultRecords: VerificationRecord[] = [
    {
      id: "rec_1",
      type: "employment",
      title: "Current Employment Verification",
      issuer: "XYZ Distribution Center",
      dateIssued: "2026-05-20",
      verificationStatus: "verified",
      description: "Full-time Operations Manager, hired Jan 2025",
    },
    {
      id: "rec_2",
      type: "income",
      title: "30-Day Income Statement",
      issuer: "XYZ Distribution Center",
      dateIssued: "2026-05-15",
      verificationStatus: "verified",
      description: "Pay stubs for April 2026 showing consistent employment",
    },
    {
      id: "rec_3",
      type: "housing",
      title: "Housing Lease Agreement",
      issuer: "Riverside Apartments",
      dateIssued: "2025-12-01",
      expiryDate: "2026-11-30",
      verificationStatus: "verified",
      description: "12-month lease, on-time payments verified",
    },
    {
      id: "rec_4",
      type: "milestone",
      title: "6-Month Sobriety Milestone",
      dateIssued: "2026-05-25",
      verificationStatus: "verified",
      description: "Self-verified milestone tracker and accountability record",
    },
    {
      id: "rec_5",
      type: "custom",
      title: "Community Service Completion",
      issuer: "City Parks Department",
      dateIssued: "2026-04-10",
      verificationStatus: "verified",
      description: "100 hours of community service completed",
    },
    {
      id: "rec_6",
      type: "education",
      title: "GED Certification Pending",
      dateIssued: "2026-06-01",
      verificationStatus: "pending",
      description: "Test scheduled for June 15, 2026",
    },
  ];

  const defaultPackets: ProofPacket[] = [
    {
      id: "pkg_1",
      name: "Employment Support Letter",
      type: "support-letter",
      createdAt: "2026-05-20",
      lastModified: "2026-05-22",
      recipient: "Parole Officer",
      status: "sent",
      itemsIncluded: [
        "Employment verification",
        "Pay stub summary",
        "Employer recommendation",
        "Job stability narrative",
      ],
    },
    {
      id: "pkg_2",
      name: "Housing Readiness Packet",
      type: "housing-packet",
      createdAt: "2026-05-10",
      lastModified: "2026-05-18",
      recipient: "Landlord Application",
      status: "ready",
      itemsIncluded: [
        "Housing history",
        "Income verification",
        "References",
        "Stability narrative",
      ],
    },
    {
      id: "pkg_3",
      name: "Treatment Progress Summary",
      type: "custom",
      createdAt: "2026-04-15",
      lastModified: "2026-05-25",
      recipient: "Treatment Provider",
      status: "sent",
      itemsIncluded: [
        "Sobriety timeline",
        "Milestones achieved",
        "Personal statement",
        "Accountability records",
      ],
    },
    {
      id: "pkg_4",
      name: "Full Life Reconstruction Packet",
      type: "support-letter",
      createdAt: "2026-05-01",
      lastModified: "2026-05-23",
      status: "draft",
      itemsIncluded: [
        "Career trajectory",
        "Housing stability",
        "Personal statement",
        "Verification records",
        "Milestone timeline",
      ],
    },
  ];

  const displayRecords = records || defaultRecords;
  const displayPackets = packets || defaultPackets;
  const activeRecord = displayRecords.find((r) => r.id === selectedRecord);

  const recordTypeColor = (type: string) => {
    if (type === "employment") return "blue";
    if (type === "income") return "green";
    if (type === "housing") return "yellow";
    if (type === "education") return "blue";
    if (type === "milestone") return "yellow";
    return "neutral";
  };

  const statusColor = (status: string) => {
    if (status === "verified") return "green";
    if (status === "pending") return "yellow";
    if (status === "expired") return "red";
    return "neutral";
  };

  const packetStatusColor = (status: string) => {
    if (status === "sent") return "green";
    if (status === "accepted") return "yellow";
    if (status === "ready") return "blue";
    return "neutral";
  };

  const verifiedCount = displayRecords.filter((r) => r.verificationStatus === "verified").length;
  const sentPackets = displayPackets.filter((p) => p.status === "sent" || p.status === "accepted").length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-white">Proof Dashboard</h1>
        <p className="mt-2 text-base leading-7 text-slate-400">
          Your verification records and proof packets. Everything here can be exported, printed, or
          sent directly to employers, housing, courts, and treatment providers.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Records</p>
          <p className="mt-2 text-2xl font-black text-white">{displayRecords.length}</p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Verified</p>
          <p className="mt-2 text-2xl font-black text-white">{verifiedCount}</p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Proof Packets</p>
          <p className="mt-2 text-2xl font-black text-white">{displayPackets.length}</p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Sent/Accepted</p>
          <p className="mt-2 text-2xl font-black text-white">{sentPackets}</p>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex gap-2 border-b border-[var(--fm-border)]">
        <button
          onClick={() => setViewMode("records")}
          className={`px-4 py-3 text-sm font-semibold transition ${
            viewMode === "records"
              ? "border-b-2 border-[var(--fm-melon)] text-white"
              : "text-slate-400 hover:text-slate-300"
          }`}
        >
          Verification Records
        </button>
        <button
          onClick={() => setViewMode("packets")}
          className={`px-4 py-3 text-sm font-semibold transition ${
            viewMode === "packets"
              ? "border-b-2 border-[var(--fm-melon)] text-white"
              : "text-slate-400 hover:text-slate-300"
          }`}
        >
          Proof Packets
        </button>
      </div>

      {viewMode === "records" && (
        <div className="grid gap-8 xl:grid-cols-3">
          {/* Records List */}
          <div className="space-y-3 xl:col-span-2">
            {displayRecords.map((record) => (
              <button
                key={record.id}
                onClick={() => setSelectedRecord(record.id)}
                className={`w-full rounded-lg border p-4 text-left transition ${
                  selectedRecord === record.id
                    ? "border-[var(--fm-melon)] bg-[var(--fm-melon-dim)]"
                    : "border-[var(--fm-border)] bg-[var(--fm-surface)] hover:border-[var(--fm-border-strong)] hover:bg-[var(--fm-surface-raised)]"
                }`}
              >
                <div className="mb-2 flex items-start justify-between">
                  <div>
                    <h3 className="font-black text-white">{record.title}</h3>
                    {record.issuer && (
                      <p className="mt-1 text-sm text-slate-500">{record.issuer}</p>
                    )}
                  </div>
                  <FMMetaPill tone={statusColor(record.verificationStatus)}>
                    {record.verificationStatus}
                  </FMMetaPill>
                </div>
                <div className="flex flex-wrap gap-2">
                  <FMMetaPill tone={recordTypeColor(record.type)}>{record.type}</FMMetaPill>
                  <FMMetaPill tone="neutral">
                    {new Date(record.dateIssued).toLocaleDateString()}
                  </FMMetaPill>
                </div>
              </button>
            ))}
          </div>

          {/* Record Detail */}
          {activeRecord ? (
            <div className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
              <h2 className="text-lg font-black text-white">{activeRecord.title}</h2>
              {activeRecord.issuer && (
                <p className="mt-2 text-sm font-semibold text-slate-400">{activeRecord.issuer}</p>
              )}

              <div className="mt-4 space-y-4 border-t border-[var(--fm-border)] pt-4">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Description</p>
                  <p className="mt-2 text-sm text-slate-400">{activeRecord.description}</p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Date Issued</p>
                  <p className="mt-1 text-sm text-white">
                    {new Date(activeRecord.dateIssued).toLocaleDateString()}
                  </p>
                </div>

                {activeRecord.expiryDate && (
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">Expiry Date</p>
                    <p className="mt-1 text-sm text-white">
                      {new Date(activeRecord.expiryDate).toLocaleDateString()}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <FMMetaPill tone={recordTypeColor(activeRecord.type)}>
                    {activeRecord.type}
                  </FMMetaPill>
                  <FMMetaPill tone={statusColor(activeRecord.verificationStatus)}>
                    {activeRecord.verificationStatus}
                  </FMMetaPill>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                <button className="rounded-lg border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]">
                  Download
                </button>
                <button className="rounded-lg border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white transition hover:border-[var(--fm-border-strong)]">
                  Print
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-[var(--fm-border-strong)] bg-[var(--fm-surface-soft)] p-5 text-center">
              <p className="text-sm text-slate-400">Select a record to view details</p>
            </div>
          )}
        </div>
      )}

      {viewMode === "packets" && (
        <div className="space-y-4">
          {displayPackets.map((packet) => (
            <div
              key={packet.id}
              className="rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5"
            >
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-black text-white">{packet.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Created {new Date(packet.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <FMMetaPill tone={packetStatusColor(packet.status)}>{packet.status}</FMMetaPill>
                  {packet.recipient && (
                    <p className="mt-2 text-xs text-slate-500">{packet.recipient}</p>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Includes</p>
                <div className="flex flex-wrap gap-2">
                  {packet.itemsIncluded.map((item, idx) => (
                    <FMMetaPill key={idx} tone="neutral">
                      {item}
                    </FMMetaPill>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--fm-border)] pt-4">
                <button className="rounded-lg border border-[var(--fm-border)] px-4 py-2 text-sm font-semibold text-white transition hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)]">
                  View
                </button>
                <button className="rounded-lg border border-[var(--fm-border)] px-4 py-2 text-sm font-semibold text-white transition hover:border-[var(--fm-border-strong)]">
                  Download PDF
                </button>
                <button className="rounded-lg border border-[var(--fm-border)] px-4 py-2 text-sm font-semibold text-white transition hover:border-[var(--fm-border-strong)]">
                  Print
                </button>
                {packet.status === "draft" && (
                  <button className="rounded-lg border border-[var(--fm-border)] px-4 py-2 text-sm font-semibold text-white transition hover:border-[var(--fm-border-strong)]">
                    Send/Export
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
