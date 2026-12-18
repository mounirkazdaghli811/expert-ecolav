import { earnPoints, rewards, tiers, tier } from './loyalty-rules.js?v=2';

const words = (fr, it) =>
  `<span data-no-translate class="lp-fr">${fr}</span><span data-no-translate class="lp-it">${it}</span>`;
const icons = { express: 'gift', vacuum: 'sparkles', scent: 'sparkle', premium: 'badge-check' };
const icon = (name) => `<img alt="" width="22" height="22" src="/loyalty/${name}.svg">`;
const eligibility = () => words(
  'Le programme de fidélité est réservé aux clients ayant un compte vérifié. Les réservations en mode « Client passager » ne rapportent aucun point.',
  'Il programma fedeltà è riservato ai clienti con un account verificato. Le prenotazioni come «Cliente occasionale» non danno diritto a punti.',
);
export const guestNotice = () =>
  `<aside id="guest-loyalty" class="lp-guest">${icon('star')}<div>${eligibility()}</div></aside>`;
const level = (balance) => {
  const [, fr, it] = tiers.find((t) => t[0] === tier(balance));
  return words(fr, it);
};
const title = (r) => words(r.fr, r.it);
const byId = (id) => rewards.find((r) => r.id === id);
const meter = (balance, target) =>
  `<div class="lp-track" role="meter" aria-label="Points" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${Math.min(balance, target)}"><i style="width:${Math.min(100, (balance * 100) / target)}%"></i></div>`;
const rate = () =>
  words('1 DT payé = 0,7 point, arrondi par lavage.', '1 DT pagato = 0,7 punti, arrotondati per lavaggio.');
const rewardList = (account) =>
  `<div class="lp-rewards">${rewards
    .map((r) => {
      const disabled = account && account.balance < r.cost;
      return `<article><div class="lp-between">${icon(icons[r.id])}<strong>${r.cost} pts</strong></div>
 <h3>${title(r)}</h3>${account ? `<button type="button" class="${disabled ? 'outline' : 'primary'} small" data-get-reward="${r.id}" ${disabled ? 'disabled' : ''}>${disabled ? words('Solde insuffisant', 'Saldo insufficiente') : words('Utiliser', 'Utilizza')}</button>` : ''}</article>`;
    })
    .join('')}</div>`;

export const landingLoyalty = () => `<section id="fidelite" class="future-section nx-section lp">
  <div class="section-heading"><div><div class="eyebrow">ECOLAV / ${words('FIDÉLITÉ', 'FEDELTÀ')}</div>
  <h2>${words('Vos lavages vous récompensent.', 'I tuoi lavaggi ti premiano.')}</h2></div>
  <p>${eligibility()}</p></div>
  ${rewardList()}
  <div class="lp-between lp-footer"><span>${rate()}</span><button type="button" data-home="book" class="outline">${words('Accéder à mon compte', 'Accedi al mio account')} ↗</button></div>
</section>`;

export const estimate = (
  total,
  balance,
) => `<div class="lp-estimate">${icon('star')} <b>+${earnPoints(total)} pts</b>
  <span>${words('après encaissement', 'dopo il pagamento')}${Number.isInteger(balance) ? words(' · Solde estimé ' + (balance + earnPoints(total)) + ' pts', ' · Saldo previsto ' + (balance + earnPoints(total)) + ' pts') : ''}</span></div>`;
export const tag = (total) => `<small class="lp-badge">+${earnPoints(total)} pts</small>`;
export const historyPoints = (r) =>
  r.status !== 'confirmed'
    ? ''
    : r.paid_at
      ? r.loyalty_points
        ? `<div class="lp-estimate">${icon('check')} +${r.loyalty_points} pts · ${words('Crédités', 'Accreditati')}</div>`
        : ''
      : estimate(r.total);
export const navLabel = (account) => `${words('Fidélité', 'Fedeltà')} · ${account?.balance || 0} pts`;
export const wallet = (account) =>
  !account ? '' : `<button type="button" class="lp-wallet" data-wallet>${walletContent(account)}</button>`;
export const walletContent = (
  account,
) => `<span class="lp-between"><span>${icon('crown')} ${words('Ma cagnotte', 'Il mio saldo')} · ${level(account.balance)}</span><b>${account.balance} pts ↗</b></span>
  ${meter(account.balance, 250)}
  <span class="lp-between"><small>${words('Progression vers Or', 'Verso Oro')}</small><small>${account.balance} / 250 pts</small></span>`;
const voucherCode = (id) => 'ECO-' + String(id).padStart(5, '0');
function vouchers(account, admin = false) {
  if (!account.vouchers.length) return '';
  return `<section class="lp-box"><h2>${words('Bons à présenter en station', 'Buoni da presentare in sede')}</h2>
 ${account.vouchers
   .map(
     (
       v,
     ) => `<div class="lp-line"><span><b>${title(byId(v.reward))}</b><br><code>${voucherCode(v.id)}</code></span>
 ${admin ? `<button type="button" class="primary small" data-fulfill="${v.id}">Valider le bon</button>` : `<b>${words('Disponible', 'Disponibile')}</b>`}</div>`,
   )
   .join('')}</section>`;
}
export function adminLoyalty(account) {
  if (!account) return '';
  return `<div class="lp"><div class="lp-between"><h3>${level(account.balance)} · ${account.balance} pts</h3><span>+${account.earned} pts au total</span></div>
 <p>Vérifiez le bon du client, appliquez l’avantage en station, puis validez sa remise une seule fois.</p>
 ${vouchers(account, true) || '<p>Aucun bon en attente.</p>'}${transactions(account)}</div>`;
}
function transactions(account) {
  if (!account.events.length)
    return `<p>${words('Votre premier lavage payé apparaîtra ici.', 'Qui comparirà il tuo primo lavaggio pagato.')}</p>`;
  return account.events
    .map(
      (
        e,
      ) => `<div class="lp-line"><span>${e.reward ? title(byId(e.reward)) : words('Réservation n° ', 'Prenotazione n° ') + e.reservation_id}
 <small>${new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Tunis' }).format(new Date(e.created_at))}${e.reward ? (e.fulfilled_at ? words(' · Bon utilisé', ' · Buono utilizzato') : words(' · Bon disponible', ' · Buono disponibile')) : ''}</small></span>
 <b class="${e.points < 0 ? 'lp-spent' : ''}">${e.points > 0 ? '+' : ''}${e.points} pts</b></div>`,
    )
    .join('');
}

export function loyaltyView(account) {
  const { balance } = account;
  return `<div class="lp stack">
 <div class="lp-between"><div><div class="eyebrow">Eco’Lav / ${words('Espace client', 'Area clienti')}</div><h1>${words('Ma fidélité', 'La mia fedeltà')}</h1></div>
 <button type="button" class="primary" id="lp-book">${words('Réserver un lavage', 'Prenota un lavaggio')} ↗</button></div>
 <div class="lp-hero">
 <div><div class="lp-between"><span>${words('Solde disponible', 'Saldo disponibile')}</span><b>${icon('crown')} ${level(balance)}</b></div>
 <div class="lp-score">${balance} <small>pts</small></div>${meter(balance, 250)}
 <p>${balance >= 250 ? words('Niveau Or atteint', 'Livello Oro raggiunto') : words('Encore ' + (250 - balance) + ' pts avant le niveau Or', 'Mancano ' + (250 - balance) + ' punti al livello Oro')}</p></div>
 <div><div class="lp-between">${icon('gift')}<b>${Math.min(balance, 100)} / 100 pts</b></div>
 <h2>${title(rewards[0])}</h2>${meter(balance, 100)}
 <p>${balance >= 100 ? words('Votre récompense est disponible.', 'Il tuo premio è disponibile.') : words('Encore ' + (100 - balance) + ' pts pour le débloquer.', 'Mancano ' + (100 - balance) + ' punti per sbloccarlo.')}</p></div>
 </div>
 ${vouchers(account)}
 <section class="lp-box"><div class="lp-between"><h2>${words('Mes récompenses', 'I miei premi')}</h2><small>${rate()}</small></div>
 ${rewardList(account)}
 <p>${words('Les points sont débités à la création du bon. Présentez-le en station avant de payer.', 'I punti vengono scalati alla creazione del buono. Mostralo in sede prima di pagare.')}</p></section>
 <section class="lp-levels">${tiers
   .map(
     ([
       id,
       fr,
       it,
       range,
       details,
       detailsIt,
     ]) => `<article class="${account.tier === id ? 'lp-current' : ''}"><div class="lp-between"><h3>${words(fr, it)}</h3><b>${range} pts</b></div>
 <p>${words(details, detailsIt)}</p>${id === account.tier ? `<small>${words('Votre niveau', 'Il tuo livello')}</small>` : ''}</article>`,
   )
   .join('')}</section>
 <section class="lp-box"><div class="lp-between"><h2>${words('Historique des points', 'Cronologia dei punti')}</h2><strong>+${account.earned} pts</strong></div>${transactions(account)}</section>
 </div>`;
}

export function bindRewards(root, account, { getLang, api, refresh, toast, err }) {
  root.querySelectorAll('[data-get-reward]').forEach((button) => {
    button.onclick = async () => {
      const r = byId(button.dataset.getReward),
        it = getLang() === 'it';
      if (
        button.disabled ||
        !confirm(
          it
            ? `Convertire ${r.cost} punti in un buono «${r.it}»?`
            : `Échanger ${r.cost} points contre le bon « ${r.fr} » ?`,
        )
      )
        return;
      button.disabled = true;
      try {
        const next = await api('client/loyalty/redeem', 'POST', {
          reward: r.id,
          revision: account.revision,
          confirm: true,
        });
        if (!root.isConnected) return;
        refresh(next);
        toast(it ? 'Buono disponibile' : 'Bon disponible');
      } catch (error) {
        if (root.isConnected) {
          err(error);
          refresh();
        }
      }
    };
  });
}
