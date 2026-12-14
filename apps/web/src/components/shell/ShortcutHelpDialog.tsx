'use client';

import { Fragment, useEffect, useRef } from 'react';
import { shortcutHelp } from '@/lib/shortcuts';

const kbdClass = 'rounded border border-foreground/30 px-1.5 py-0.5 font-mono text-xs';

/** The list of keyboard shortcuts; opened with `?`. */
export function ShortcutHelpDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="shortcut-help-title"
      className="m-auto w-full max-w-md rounded-lg border border-foreground/20 bg-background p-0 text-foreground backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id="shortcut-help-title" className="text-lg font-semibold">
          Keyboard shortcuts
        </h2>
        {shortcutHelp().map((group) => (
          <section key={group.group} className="flex flex-col gap-1">
            <h3 className="text-xs font-medium opacity-70">{group.group}</h3>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
              {group.items.map((item) => (
                <Fragment key={item.label}>
                  <dt>{item.label}</dt>
                  <dd className="flex items-center justify-end gap-1">
                    {item.keys.map((sequence, index) => (
                      <Fragment key={sequence.join(' ')}>
                        {index > 0 && <span className="text-xs opacity-70">or</span>}
                        {sequence.map((key, position) => (
                          <Fragment key={key}>
                            {position > 0 && <span className="text-xs opacity-70">then</span>}
                            <kbd className={kbdClass}>{key}</kbd>
                          </Fragment>
                        ))}
                      </Fragment>
                    ))}
                  </dd>
                </Fragment>
              ))}
            </dl>
          </section>
        ))}
        <p className="text-xs opacity-70">
          Shortcuts are off while you type in a field or a dialog is open.
        </p>
        <button
          type="button"
          autoFocus
          onClick={() => dialogRef.current?.close()}
          className="self-end rounded-md border border-foreground/20 px-3 py-2 text-sm"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
