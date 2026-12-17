import {
  LoaderCircle,
  MonitorSmartphone,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useAuth from "../hooks/useAuth.js";
import { apiRequest } from "../lib/api.js";
import { KIOSK_PATH } from "../lib/kiosk.js";
import {
  DIALOG_BUTTON,
  DIALOG_CANCEL_BUTTON,
  DIALOG_INPUT,
  DIALOG_PRIMARY_BUTTON,
} from "./AdminDialog.jsx";
import "../styles/visit-history.css";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  month: "short",
});

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled])";

// A tablet on a stand showing the visitor kiosk.
function TabletArt() {
  return (
    <svg
      aria-hidden="true"
      className="vh-dart"
      fill="none"
      height="132"
      viewBox="0 0 138 132"
      width="138"
    >
      <ellipse cx="70" cy="124" fill="var(--c-line)" rx="54" ry="6" />
      <path d="M62 100h16l6 20H56Z" fill="var(--c-dark)" />
      <rect
        fill="var(--c-surface)"
        height="70"
        rx="10"
        stroke="var(--c)"
        strokeWidth="2.5"
        width="96"
        x="22"
        y="30"
      />
      <rect fill="var(--c-tint)" height="54" rx="5" width="80" x="30" y="38" />
      <rect fill="var(--c)" height="6" rx="3" width="40" x="50" y="48" />
      <rect
        fill="var(--c-accent)"
        height="5"
        rx="2.5"
        width="28"
        x="56"
        y="60"
      />
      <rect fill="var(--c)" height="12" rx="6" width="36" x="52" y="72" />
      <path d="M10 56l3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" fill="#f59e0b" />
      <circle cx="126" cy="34" fill="var(--c-accent)" r="4" />
    </svg>
  );
}

function Rings() {
  return (
    <svg
      aria-hidden="true"
      className="vh-dgeo"
      fill="none"
      height="220"
      viewBox="0 0 300 220"
      width="300"
    >
      <circle
        cx="250"
        cy="40"
        r="58"
        stroke="var(--c-line)"
        strokeWidth="1.5"
      />
      <circle
        cx="250"
        cy="40"
        r="96"
        stroke="var(--c-line)"
        strokeWidth="1.5"
      />
      <circle
        cx="250"
        cy="40"
        r="134"
        stroke="var(--c-line)"
        strokeDasharray="3 7"
        strokeWidth="1.5"
      />
    </svg>
  );
}

// Opened from the sidebar's Set up kiosk button. Setting up turns the
// browser it runs in into a reception kiosk for a year and signs staff
// out, so the tablet is left on the kiosk rather than the staff app.
// The list removes a lost or stolen tablet; it stops on its next use.
// It slides in from the right and is portalled to <body>, because the
// sidebar it is opened from would otherwise trap it in its own width.
export default function KioskDevicesDialog({ onClose }) {
  const { session, signOut } = useAuth();
  const labelId = useId();
  const hintId = useId();
  const errorId = useId();
  const [label, setLabel] = useState("");
  const [setupError, setSetupError] = useState("");
  const [settingUp, setSettingUp] = useState(false);
  const [devices, setDevices] = useState({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);
  const panelRef = useRef(null);
  const closeRef = useRef(null);

  const authorization = `Bearer ${session?.access_token || ""}`;

  useEffect(() => {
    const controller = new AbortController();

    apiRequest("/api/staff/session?kiosks=1", {
      headers: { Authorization: authorization },
      method: "GET",
      signal: controller.signal,
    })
      .then((result) => {
        setDevices({
          kiosks: Array.isArray(result?.kiosks) ? result.kiosks : [],
          status: "ready",
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted && error?.name !== "AbortError") {
          setDevices({ status: "error" });
        }
      });

    return () => controller.abort();
  }, [authorization, refreshKey]);

  async function setUpKiosk(event) {
    event.preventDefault();

    const name = label.trim();

    if (name.length < 2 || name.length > 60) {
      setSetupError("Name the tablet in 2 to 60 characters.");
      return;
    }

    setSettingUp(true);
    setSetupError("");

    try {
      await apiRequest("/api/staff/session?kiosk=1", {
        body: JSON.stringify({ label: name }),
        headers: { Authorization: authorization },
        method: "POST",
      });
    } catch (error) {
      setSetupError(
        error?.status === 400 && error.message
          ? error.message
          : "This device could not be set up as a kiosk. Try again.",
      );
      setSettingUp(false);
      return;
    }

    await signOut().catch(() => undefined);
    window.location.assign(KIOSK_PATH);
  }

  useEffect(() => {
    closeRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function close() {
    if (!settingUp) {
      onClose();
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusable = [
      ...(panelRef.current?.querySelectorAll(FOCUSABLE) || []),
    ];
    const first = focusable[0];
    const last = focusable.at(-1);

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  function retryList() {
    setDevices({ status: "loading" });
    setRefreshKey((current) => current + 1);
  }

  return createPortal(
    <div className="vh">
      <div aria-hidden="true" className="vh-scrim" onClick={close} />
      <aside
        aria-describedby="kiosk-drawer-description"
        aria-labelledby="kiosk-drawer-title"
        aria-modal="true"
        className="vh-drawer"
        onKeyDown={handleKeyDown}
        ref={panelRef}
        role="dialog"
      >
        <div className="vh-dhead">
          <Rings />
          <TabletArt />
          <button
            aria-label="Close kiosk setup"
            className="vh-dclose"
            disabled={settingUp}
            onClick={close}
            ref={closeRef}
            type="button"
          >
            <X aria-hidden="true" size={18} strokeWidth={2.2} />
          </button>
          <span className="al-eyebrowless inline-flex items-center gap-1.5">
            <MonitorSmartphone aria-hidden="true" size={16} />
            Reception kiosks
          </span>
          <h2 className="vh-dname" id="kiosk-drawer-title">
            Set up kiosk
          </h2>
          <p className="vh-dorg" id="kiosk-drawer-description">
            Turn a reception tablet into the visitor kiosk, or remove one that
            is lost or stolen.
          </p>
        </div>

        <div className="vh-dbody">
          <form
            className="vh-softcard grid gap-3"
            noValidate
            onSubmit={setUpKiosk}
          >
            <h3 className="vh-softtitle">This device</h3>

            <div className="grid gap-1.5">
              <label
                className="text-sm font-bold text-slate-800"
                htmlFor={labelId}
              >
                Tablet name
              </label>
              <input
                aria-describedby={setupError ? `${hintId} ${errorId}` : hintId}
                aria-invalid={Boolean(setupError)}
                autoComplete="off"
                className={DIALOG_INPUT}
                disabled={settingUp}
                id={labelId}
                maxLength={60}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="Tower 1 reception"
                value={label}
              />
              <p className="text-sm leading-6 text-slate-600" id={hintId}>
                You will be signed out, and this device opens the visitor kiosk
                for the next 12 months. Only use a Ministry tablet that stays at
                reception.
              </p>
              {setupError ? (
                <p
                  className="text-sm font-semibold text-red-700"
                  id={errorId}
                  role="alert"
                >
                  {setupError}
                </p>
              ) : null}
            </div>

            <button
              className={`${DIALOG_PRIMARY_BUTTON} w-full`}
              disabled={settingUp}
              type="submit"
            >
              {settingUp ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : null}
              Set up and sign out
            </button>
          </form>

          <section
            aria-labelledby="kiosk-tablets-heading"
            className="vh-softcard"
          >
            <h3 className="vh-softtitle" id="kiosk-tablets-heading">
              Set-up tablets
            </h3>

            {devices.status === "loading" ? (
              <p
                className="mt-3 inline-flex items-center gap-2 text-sm text-slate-600"
                role="status"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Loading tablets…
              </p>
            ) : null}

            {devices.status === "error" ? (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-sm text-red-700" role="alert">
                  The tablets could not be loaded.
                </p>
                <button
                  className={`${DIALOG_CANCEL_BUTTON} min-h-10 px-4`}
                  onClick={retryList}
                  type="button"
                >
                  <RefreshCw aria-hidden="true" className="size-4" />
                  Try again
                </button>
              </div>
            ) : null}

            {devices.status === "ready" && devices.kiosks.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                No tablets are set up yet.
              </p>
            ) : null}

            {devices.status === "ready" && devices.kiosks.length > 0 ? (
              <ul className="mt-3 grid gap-2">
                {devices.kiosks.map((device) => (
                  <KioskDeviceRow
                    authorization={authorization}
                    device={device}
                    key={device.id}
                    onRemoved={() =>
                      setDevices((current) => ({
                        ...current,
                        kiosks: current.kiosks.filter(
                          (kiosk) => kiosk.id !== device.id,
                        ),
                      }))
                    }
                  />
                ))}
              </ul>
            ) : null}
          </section>
        </div>
      </aside>
    </div>,
    document.body,
  );
}

function KioskDeviceRow({ authorization, device, onRemoved }) {
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");

  async function removeDevice() {
    setRemoving(true);
    setError("");

    try {
      await apiRequest(
        `/api/staff/session?kiosk=${encodeURIComponent(device.id)}`,
        {
          headers: { Authorization: authorization },
          method: "DELETE",
        },
      );
      onRemoved();
    } catch (removeError) {
      if (removeError?.status === 404) {
        onRemoved();
        return;
      }

      setError("The tablet could not be removed. Try again.");
      setRemoving(false);
    }
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-slate-950">{device.label}</p>
          <p className="mt-0.5 text-sm text-slate-600">
            Set up{device.createdByName ? ` by ${device.createdByName}` : ""} on{" "}
            {dateFormatter.format(new Date(device.createdAt))} · Last used{" "}
            {dateTimeFormatter.format(new Date(device.lastSeenAt))}
          </p>
        </div>

        {confirming ? null : (
          <button
            aria-label={`Remove ${device.label}`}
            className={`${DIALOG_BUTTON} min-h-10 border border-red-200 bg-white px-4 text-red-700 hover:bg-red-50`}
            onClick={() => setConfirming(true)}
            type="button"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Remove
          </button>
        )}
      </div>

      {confirming ? (
        <div className="mt-3 rounded-xl border border-red-200 bg-white p-3">
          <p className="text-sm text-slate-800">
            Remove <strong>{device.label}</strong>? It stops working the next
            time someone uses it.
          </p>

          {error ? (
            <p className="mt-2 text-sm font-semibold text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              className={`${DIALOG_CANCEL_BUTTON} min-h-10 px-4`}
              disabled={removing}
              onClick={() => {
                setConfirming(false);
                setError("");
              }}
              type="button"
            >
              Cancel
            </button>
            <button
              className={`${DIALOG_BUTTON} min-h-10 bg-red-700 px-4 text-white hover:bg-red-800 disabled:opacity-60`}
              disabled={removing}
              onClick={removeDevice}
              type="button"
            >
              {removing ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : null}
              Remove tablet
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
