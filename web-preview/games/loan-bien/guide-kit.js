/** Phần riêng của Loạn Biển cho màn Hướng dẫn: lấy lá ở đâu, vẽ thế nào, đọc thông tin gì. Khuôn chung ở features/guide.js. */
import { captainName, cardName, cardShortName, roleCard, roleCards, roleName } from './card/card-content.js?v=20270127a';
import { GROUP_LABEL, cardGroup, renderCaptainCard, renderEventCard, renderPlayCard, renderRoleCard } from './card/card-template.js?v=20270127a';

const NAME = { card: cardName, captain: captainName, role: roleName };
const RENDER = { card: renderPlayCard, captain: renderCaptainCard, role: renderRoleCard, event: renderEventCard };
const TEXT_ITEM = (x) => ({ title: x.nameVi || x.name, text: x.abilityVi || x.descriptionVi || x.ability || x.description || '' });

/** `catalog()` trả về dữ liệu luật đang dùng; `portrait(kind, id)` trả về đường dẫn chân dung. */
export function createLoanBienGuide({ catalog, portrait }) {
  const allEvents = () => {
    const ev = catalog()?.events || {};
    return Object.entries(ev).flatMap(([deck, list]) => (Array.isArray(list) ? list.map((x) => ({ ...x, deck, expansion: deck })) : []));
  };
  const all = (kind) => (kind === 'role' ? roleCards() : kind === 'event' ? allEvents() : catalog()?.[kind === 'card' ? 'cards' : 'characters'] || []);
  const expansions = () => catalog()?.expansions || [];
  const expName = (id) => expansions().find((e) => e.id === id)?.nameVi || '';
  return {
    all,
    expansions,
    portrait,
    name: (kind, id) => (kind === 'event' ? (allEvents().find((x) => x.id === id)?.nameVi || id) : NAME[kind](id)),
    shortName: cardShortName,
    find: (kind, id) => (kind === 'role' ? roleCard(id) : all(kind).find((x) => x.id === id)),
    render: (kind, item) => (item ? RENDER[kind](item) : ''),
    groupOf: cardGroup,
    groups: () => Object.entries(GROUP_LABEL).map(([id, label]) => [id, label.charAt(0) + label.slice(1).toLowerCase()]),
    guns: () => all('card').filter((c) => c.expansion === 'base' && c.range).sort((a, b) => a.range - b.range),
    roleSplit: () => catalog()?.roles?.distributionByPlayerCount || {},
    describe(kind, item) {
      if (kind === 'role') return { text: item.full, facts: [] };
      if (kind === 'captain') return { text: item.abilityVi, facts: [`${item.maxHp} máu`, expName(item.expansion)] };
      if (kind === 'event') return { text: item.descriptionVi || '', facts: [item.deck === 'sea_monsters' ? 'Thủy quái' : 'Sự kiện thời tiết', item.final ? 'Lá cuối cùng · ở lại hết trận' : 'Lật từ vòng 2', expName(item.deck)].filter(Boolean) };
      return { text: item.descriptionVi, facts: [`${item.count || 1} lá trong bộ`, item.range ? `Tầm bắn ${item.range}` : '', expName(item.expansion)].filter(Boolean) };
    },
    /** Mọi thứ trong một bản mở rộng, theo nhóm. Nhóm có `kind` thì vẽ bằng lá đồng bộ bộ gốc. */
    contents(id) {
      const c = catalog() || {};
      const extra = { legends: [['Thuyền trưởng huyền thoại', 'huyền thoại', c.legends?.legendaryCharacters], ['Chiến công', 'chiến công', c.legends?.feats]], great_train_robbery: [['Toa hàng', 'toa hàng', c.train?.railcars], ['Cảng dừng', 'cảng', c.train?.stations]] };
      const evItems = (Array.isArray(c.events?.[id]) ? c.events[id] : []).map((x) => ({ ...x, deck: id, expansion: id }));
      const evTitle = id === 'sea_monsters' ? 'Thủy quái' : id === 'high_noon' ? 'Lá Thời Tiết' : 'Lá Sự Kiện';
      const evUnit = id === 'sea_monsters' ? 'thủy quái' : 'lá sự kiện';
      return [
        { title: 'Thuyền trưởng mới', unit: 'thuyền trưởng', kind: 'captain', items: all('captain').filter((x) => x.expansion === id) },
        { title: 'Lá bài mới', unit: 'loại lá', kind: 'card', items: all('card').filter((x) => x.expansion === id) },
        { title: evTitle, unit: evUnit, kind: 'event', items: evItems },
        ...(extra[id] || []).map(([title, unit, items]) => ({ title, unit, items: (items || []).map(TEXT_ITEM) })),
      ].filter((g) => g.items.length);
    },
  };
}
