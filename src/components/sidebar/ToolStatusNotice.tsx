interface ToolStatusNoticeProps {
  title: string;
  description: string;
  engineLabel?: string;
}

export function ToolStatusNotice({
  title,
  description,
  engineLabel,
}: ToolStatusNoticeProps) {
  return (
    <div className="p-3 bg-[#F7F8FA] border border-[#E5E7EB] rounded-md text-xs space-y-1.5">
      <p className="font-semibold text-[#111827]">{title}</p>
      <p className="text-[#4B5563] leading-relaxed">{description}</p>
      <p className="text-[11px] text-[#6B7280]">
        Status: Belum tersedia
        {engineLabel ? ` · Target: ${engineLabel}` : ''}
      </p>
    </div>
  );
}
