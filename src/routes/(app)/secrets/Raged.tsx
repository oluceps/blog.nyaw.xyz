import { createSignal, Show, For, type VoidComponent, createEffect } from 'solid-js';
import { Decrypter } from "age-encryption";
import cfg from "~/constant";
import "~/styles/otp.css";
import ky from 'ky';

// --- OTP field: one input per character, focus follows typing ---
// The value stays a contiguous string, so focus is always pulled back to the
// first empty slot.
const OtpField = (props: {
  length: number;
  value: string;
  disabled?: boolean;
  /** Render a "$" between this slot and the next. */
  separatorAfter?: number;
  onChange: (value: string) => void;
  onComplete: (value: string) => void;
}) => {
  const inputs: HTMLInputElement[] = [];
  const focusSlot = (i: number) =>
    inputs[Math.max(0, Math.min(i, props.length - 1))]?.focus();

  const commit = (next: string, focus: number) => {
    const value = next.slice(0, props.length);
    props.onChange(value);
    focusSlot(focus);
    if (value.length === props.length) props.onComplete(value);
  };

  const onInput = (i: number, el: HTMLInputElement) => {
    const typed = el.value.replace(/\s/g, "");
    const value = props.value;
    if (typed === "") {
      // Deleted the character in this slot.
      el.value = "";
      commit(value.slice(0, i) + value.slice(i + 1), i);
      return;
    }
    // A single keystroke replaces this slot; a paste fills from here on.
    const next =
      typed.length > 1
        ? value.slice(0, i) + typed
        : value.slice(0, i) + typed + value.slice(i + 1);
    el.value = next[i] ?? "";
    commit(next, i + typed.length);
  };

  const onKeyDown = (i: number, e: KeyboardEvent) => {
    if (e.key === "Backspace" && !props.value[i] && i > 0) {
      e.preventDefault();
      commit(props.value.slice(0, i - 1) + props.value.slice(i), i - 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusSlot(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusSlot(Math.min(i + 1, props.value.length));
    }
  };

  const slot = (i: number) => (
    <input
      ref={(el) => (inputs[i] = el)}
      class="slot text-center outline-none"
      aria-label={`Passphrase character ${i + 1}`}
      autocomplete="off"
      autocapitalize="off"
      spellcheck={false}
      disabled={props.disabled}
      value={props.value[i] ?? ""}
      onFocus={(e) => {
        if (i > props.value.length) focusSlot(props.value.length);
        else e.currentTarget.select();
      }}
      onInput={(e) => onInput(i, e.currentTarget)}
      onKeyDown={(e) => onKeyDown(i, e)}
    />
  );
  const range = (from: number, to: number) =>
    Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);
  const split = () => (props.separatorAfter ?? props.length - 1) + 1;

  return (
    <div class="mx-auto flex flex-col items-center space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
      <div class="flex space-x-1">
        <For each={range(0, split())}>{slot}</For>
      </div>
      <Show when={split() < props.length}>
        <div class="slot text-slate-800 text-lg font-bold">$</div>
        <div class="flex space-x-1">
          <For each={range(split(), props.length)}>{slot}</For>
        </div>
      </Show>
    </div>
  );
};

const RageD: VoidComponent = () => {
  const availableFiles = ['8deafb0f-60fe-4558-a1a2-ccec720adfc8.age'];

  const [selectedFile, setSelectedFile] = createSignal(availableFiles[0]);
  const [password, setPassword] = createSignal("");
  const [decryptedHtml, setDecryptedHtml] = createSignal("");
  const [errorMessage, setErrorMessage] = createSignal("");
  const [isLoading, setIsLoading] = createSignal(false);
  const [isLocked, setIsLocked] = createSignal(false);

  createEffect((prev: any) => {
    const pair = { s: selectedFile(), p: password() };
    if (prev.s != pair.s || prev.p.length != pair.p.length) {
      setDecryptedHtml("")
    }
    return pair
  }, { s: "", p: "" })


  const handleDecrypt = async (pwd: string) => {
    setIsLoading(true);
    setErrorMessage("");
    setDecryptedHtml("");
    setIsLocked(true);

    if (!pwd || pwd.length < 8) {
      setErrorMessage("Please enter a complete 9 alphabet/digit(s) passphrase.");
      setIsLoading(false);
      setIsLocked(false);
      return;
    }

    const formattedPassword = pwd.slice(0, 4) + '$' + pwd.slice(4);

    try {
      const response = await fetch(`${cfg.base_url}/${selectedFile()}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }
      const encryptedData = new Uint8Array(await response.arrayBuffer());

      const d = new Decrypter();
      d.addPassphrase(formattedPassword);
      const decryptedContent = await d.decrypt(encryptedData, "text");

      setDecryptedHtml(decryptedContent);

      await ky.get(`/api/reveal-alert`);
      console.log("notify about unlocking behavior sent.");
    } catch (error) {
      console.error("Decryption process failed:", error);
      setErrorMessage("Decryption failed. Please check the file and passphrase.");
      setIsLocked(false);
    } finally {
      setIsLocked(false);
      setIsLoading(false);
    }
  };

  return (
    <div class="text-slate-800 min-h-screen p-4 sm:p-8">
      <div class="max-w-4xl mx-auto">
        <details class="bg-white rounded-md shadow-sm p-4 mb-8" open>
          <summary class="cursor-pointer font-semibold text-lg">Decryption Controls</summary>

          <div class="mt-4 pt-4 border-t border-slate-200 space-y-4">
            {/* File Selector */}
            <div>
              <label for="file-select" class="block text-sm font-medium text-slate-600 mb-1">
                Select a file:
              </label>
              <select
                id="file-select"
                value={selectedFile()}
                onChange={(e) => setSelectedFile(e.currentTarget.value)}
                disabled={isLocked()}
                class="block w-full p-2 border border-slate-300 bg-white rounded-md shadow-sm"
              >
                <For each={availableFiles}>
                  {(fileName) => <option value={fileName}>{fileName}</option>}
                </For>
              </select>
            </div>

            {/* Passphrase OTP Field */}
            <div class="flex flex-col">
              <label class="block text-md font-medium text-slate-600 mb-2">
                Enter passphrase:
              </label>
              <OtpField
                length={8}
                separatorAfter={3}
                value={password()}
                disabled={isLocked()}
                onChange={setPassword}
                onComplete={(val) => handleDecrypt(val)}
              />
            </div>

            {/* 状态提示 */}
            <Show when={isLoading()}>
              <p class="text-sprout-400 font-medium">Decrypting...</p>
            </Show>
            <Show when={isLocked() && !isLoading()}>
              <p class="text-slate-500 italic">waiting for new input</p>
            </Show>
          </div>
        </details>

        <div class="space-y-6">
          {/* Error Message */}
          <Show when={errorMessage()}>
            <div class="bg-red-50 border-l-4 border-red-400 p-4 rounded-sm">
              <p class="text-sm font-medium text-red-800">
                Error: {errorMessage()}
              </p>
            </div>
          </Show>

          {/* Decrypted Content */}
          <Show when={decryptedHtml()}>
            <article class="bg-white rounded-sm shadow-lg p-6 sm:p-10">
              <div
                class="prose prose-slate max-w-none"
                innerHTML={decryptedHtml()}
              />
            </article>
          </Show>
        </div>
      </div>
    </div>
  );
};

export default RageD;

