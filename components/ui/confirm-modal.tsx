import * as React from "react";
import { cn } from "@/lib/utils";
import { Ticket, LogOut } from "lucide-react";
import { Modal } from "./modal";

interface ConfirmModalProps {
    open: boolean;
    type: "join" | "leave";
    eventTitle?: string;
    isTeamEvent?: boolean;
    maxTeamSize?: number;
    title?: string;
    message?: string;
    confirmLabel?: string;
    onConfirm: (teamName?: string) => void;
    onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
    open,
    type,
    eventTitle,
    isTeamEvent,
    maxTeamSize,
    title,
    message,
    confirmLabel,
    onConfirm,
    onCancel,
}) => {
    const [teamName, setTeamName] = React.useState('');
    const [error, setError] = React.useState('');

    React.useEffect(() => {
        if (!open) {
            setTeamName('');
            setError('');
        }
    }, [open]);

    if (!open) return null;

    const isJoin = type === "join";

    const handleConfirm = () => {
        if (isJoin && isTeamEvent) {
            if (!teamName.trim()) {
                setError('A team name is required');
                return;
            }
        }
        onConfirm(isTeamEvent ? teamName.trim() : undefined);
    };

    return (
        <Modal
            isOpen={open}
            onClose={onCancel}
            role="alertdialog"
            ariaLabelledBy="confirm-modal-title"
            className="max-w-sm rounded-2xl p-6 bg-card border-white/10"
        >
            <div>
                {/* Icon */}
                <div className="flex justify-center mb-4">
                    <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl"
                        style={{
                            background: isJoin
                                ? "rgba(244,63,94,0.12)"
                                : "rgba(239,68,68,0.1)",
                            border: `1px solid ${isJoin ? "rgba(244,63,94,0.3)" : "rgba(239,68,68,0.25)"}`,
                            boxShadow: isJoin
                                ? "0 0 30px rgba(244,63,94,0.15)"
                                : "0 0 30px rgba(239,68,68,0.15)",
                        }}
                    >
                        {isJoin ? (
                            <Ticket className="h-6 w-6 text-rose-400" />
                        ) : (
                            <LogOut className="h-6 w-6 text-red-500" />
                        )}
                    </div>
                </div>

                {/* Title */}
                <h3
                    id="confirm-modal-title"
                    className="text-center text-lg font-bold mb-1 text-slate-50"
                >
                    {title || (isJoin ? "Get Your Ticket?" : "Leave This Event?")}
                </h3>

                {/* Subtitle */}
                <p className="text-center text-sm mb-4 text-slate-400">
                    {message || (isJoin
                        ? (isTeamEvent
                            ? `This is a Team Event (Max ${maxTeamSize} members)! Enter a team name below to register your group, or join an existing team.`
                            : `You're about to register${eventTitle ? ` for "${eventTitle}"` : ""}. A spot will be reserved for you.`)
                        : `You're about to leave${eventTitle ? ` "${eventTitle}"` : " this event"}. Your spot will be released.`)}
                </p>

                {isJoin && !!isTeamEvent && (
                    <div className="mb-6">
                        <label htmlFor="confirm-team-name" className="sr-only">
                            Team Name
                        </label>
                        <input
                            id="confirm-team-name"
                            type="text"
                            placeholder="Enter Team Name..."
                            value={teamName}
                            aria-invalid={!!error}
                            aria-describedby={error ? "confirm-team-error" : undefined}
                            onChange={(e) => {
                                setTeamName(e.target.value);
                                setError('');
                            }}
                            className={cn(
                                "w-full rounded-xl border bg-black/20 px-4 py-3 text-sm text-white outline-none transition-all focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/20 placeholder:text-slate-400",
                                error ? "border-red-500/50 ring-red-500/20" : "border-white/10 hover:border-white/20"
                            )}
                        />
                        {error && (
                            <p id="confirm-team-error" role="alert" className="text-red-400 text-xs mt-2 pl-1 animate-in slide-in-from-top-1">
                                {error}
                            </p>
                        )}
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 mt-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex-1 min-h-[44px] rounded-xl py-2.5 text-sm font-medium bg-white/[0.06] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        className={cn(
                            "flex-1 min-h-[44px] rounded-xl py-2.5 text-sm font-semibold text-white border border-white/10 transition-all hover:opacity-95 cursor-pointer",
                            isJoin
                                ? "bg-gradient-to-r from-rose-500 to-amber-500 shadow-lg shadow-rose-500/25"
                                : "bg-gradient-to-br from-red-500 to-red-600 shadow-[0_0_20px_rgba(239,68,68,0.4)]"
                        )}
                    >
                        {confirmLabel || (isJoin ? "Confirm Registration" : "Leave Event")}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export { ConfirmModal };
