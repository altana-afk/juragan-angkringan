import { tr } from '../../i18n/i18n';
import { REDEEM_LIMITS } from '../../premium/redeem';
import { el } from '../dom';

/**
 * Kolom "Masukkan kode" (0.29.0), dipakai di panel Akun dan Kotak Surat. Huruf besar otomatis; hasil (berhasil /
 * gagal) tampil di bawahnya. Hadiah tidak langsung masuk: dikirim sebagai surat ke Kotak Surat.
 */
export function redeemForm(redeem: (code: string) => Promise<{ ok: boolean; message: string }>, openMail?: () => void): HTMLElement {
  const input = el('input', {
    className: 'account-input redeem-input',
    attrs: { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: String(REDEEM_LIMITS.maxLength + 8), placeholder: tr('KODE HADIAH'), 'aria-label': tr('Kode redeem') },
  }) as HTMLInputElement;
  const button = el('button', { className: 'btn btn-primary', text: tr('Tukar'), attrs: { type: 'submit' } }) as HTMLButtonElement;
  const msg = el('p', { className: 'account-msg redeem-msg', attrs: { role: 'status', hidden: '' } });
  const open = el('button', { className: 'link-btn', text: tr('Buka Kotak Surat'), attrs: { type: 'button', hidden: '' }, onClick: () => openMail?.() });
  input.addEventListener('input', () => {
    const pos = input.selectionStart;
    input.value = input.value.toUpperCase();
    if (pos !== null) input.setSelectionRange(pos, pos);
  });
  const form = el('form', {
    className: 'redeem-form',
    children: [el('label', { className: 'account-label', text: tr('Masukkan kode') }), el('div', { className: 'redeem-row', children: [input, button] }), msg, open],
  }) as HTMLFormElement;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    msg.hidden = true;
    open.hidden = true;
    void redeem(input.value)
      .then((r) => {
        msg.textContent = r.message;
        msg.classList.toggle('is-bad', !r.ok);
        msg.classList.toggle('is-good', r.ok);
        msg.hidden = false;
        if (r.ok) {
          input.value = '';
          open.hidden = !openMail;
        }
      })
      .finally(() => {
        button.disabled = false;
      });
  });
  return form;
}
