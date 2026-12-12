/** Collects the lines shown during a single call to play. */
export function createDialogueLog() {
  const button = document.getElementById('dlgHistory') as HTMLButtonElement;
  const dialog = document.getElementById('dialogueLog') as HTMLDialogElement;
  const close = document.getElementById('closeDialogueLog') as HTMLButtonElement;
  const lines = document.getElementById('logLines')!;

  button.disabled = true;
  lines.replaceChildren();
  button.onclick = event => {
    event.stopPropagation();
    if (button.disabled || dialog.open) return;
    dialog.showModal();
    lines.scrollTop = lines.scrollHeight;
  };
  close.onclick = () => dialog.close();

  return {
    isOpen: () => dialog.open,
    record(speaker: string, text: string) {
      const line = document.createElement('p');
      if (speaker) {
        const name = document.createElement('strong');
        name.textContent = speaker;
        line.append(name, ' ');
      }
      line.append(text);
      lines.append(line);
      button.disabled = false;
    },
    dispose() {
      if (dialog.open) dialog.close();
      button.onclick = null;
      close.onclick = null;
      lines.replaceChildren();
    },
  };
}
