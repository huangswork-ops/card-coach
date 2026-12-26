// Trading card game catalogue and starter guides. Checked December 2026; rules change.
(function (root) {
  const GUIDES = {
    magic: { name: 'Magic: The Gathering', official: 'https://magic.wizards.com/en/how-to-play',
      setup: ['Take a ready-made starter deck each. You start at 20 life.', 'Shuffle and draw 7. Unhappy with them? You may shuffle and redraw, ending with one card fewer each time.'],
      turn: ['Untap your cards, handle upkeep effects, then draw.', 'Main phase: play 1 land and cast what your mana can pay for.', 'Combat: attack with creatures. The defender chooses blockers.', 'Second main phase, then end your turn.'],
      watch: ['Whoever goes first does not draw on turn one.', 'A creature cannot attack on the turn it arrives, unless its card allows it.'],
      win: 'Bring your opponent to 0 life. A player who must draw from an empty deck loses.' },
    yugioh: { name: 'Yu-Gi-Oh!', official: 'https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf',
      setup: ['Take a ready-made deck each. You start at 8000 Life Points.', 'Shuffle and draw 5.'],
      turn: ['Draw Phase, then Standby Phase.', 'Main Phase 1: 1 Normal Summon or Set, plus spells, traps and effects.', 'Battle Phase: attack.', 'Main Phase 2, then End Phase.'],
      watch: ['Whoever goes first does not draw or attack on turn one.', 'Bigger monsters need Tributes to Normal Summon.'],
      win: 'Bring your opponent to 0 Life Points. A player who cannot draw when they must loses.' },
    onepiece: { name: 'One Piece', official: 'https://en.onepiece-cardgame.com/play-guide',
      setup: ['Each takes a Leader, a 50-card deck and 10 DON!! cards.', 'Draw 5. You may redraw once.', 'Put cards from your deck face down as Life, as many as your Leader shows.'],
      turn: ['Refresh: stand your rested cards up.', 'Draw 1 card.', 'DON!!: add 2 DON!! cards.', 'Main: play cards, give DON!! for power, attack.', 'End your turn.'],
      watch: ['Whoever goes first does not draw, and gets only 1 DON!!.', 'Neither player can battle on their first turn.'],
      win: 'Hit the opposing Leader when they have no Life left, or have them run out of deck.' },
    lorcana: { name: 'Disney Lorcana', official: 'https://files.disneylorcana.com/Shimmering-Skies_Quick_Start_Book_EN.pdf',
      setup: ['Take a ready-made starter deck each.', 'Draw 7. You may put some back and draw again once.'],
      turn: ['Ready your cards, then draw.', 'You may put 1 card with the ink symbol into your inkwell.', 'Spend ink to play cards.', 'Quest for lore, or challenge an exerted character.'],
      watch: ['Whoever goes first does not draw on turn one.', 'A new character cannot quest or challenge until your next turn.'],
      win: 'Reach 20 lore first. Running out of cards also loses.' },
    riftbound: { name: 'Riftbound', official: 'https://riftbound.leagueoflegends.com/en-us/news/rules-and-releases/how-to-play-get-started',
      setup: ['Take a ready-made deck each: a champion legend, a main deck, 12 runes and battlefields.', 'Put the battlefields in the middle and draw your opening hand.'],
      turn: ['Ready your tired cards.', 'Score a point for each battlefield you still hold.', 'Channel 2 runes, then draw 1 card.', 'Play cards and move units to take battlefields.'],
      watch: ['Taking a battlefield also scores a point.', 'To win by taking one, your last point needs every battlefield scored that turn.'],
      win: 'Be first to 8 points in a two-player game.' },
    starwars: { name: 'Star Wars: Unlimited', official: 'https://starwarsunlimited.com/articles/launch-sequence',
      setup: ['Take a ready-made deck each, with its leader and base.', 'Decide at random who has the initiative.', 'Draw your hand, then put 2 of those cards face down as resources.'],
      turn: ['Players take one action at a time: play a card, attack, use an ability, take the initiative or pass.', 'When both pass, each draws 2 cards.', 'You may turn 1 card into a resource.', 'Ready your tired cards and start again.'],
      watch: ['Units usually arrive tired, so they cannot attack at once.', 'Cards outside your leader and base colours cost more.'],
      win: 'Destroy the other base. Most have 30 points of health.' },
    fab: { name: 'Flesh and Blood', official: 'https://legacy.fabtcg.com/en/learn-to-play/quickstart-rules/',
      setup: ['Take a ready-made hero deck each, with its weapon and equipment.', 'Draw cards equal to your hero\u2019s intellect, usually 4.'],
      turn: ['You get 1 action point.', 'Discard a card into the pitch zone to pay costs.', 'Attack or use actions. The defender may block with cards.', 'At the end, you may save 1 card in your arsenal, then draw back up.'],
      watch: ['Only cards with "go again" give you another action.', 'After the very first turn, both players draw back up.'],
      win: 'Reduce the other hero to 0 life.' }
  };
  const LISTED = [
    ['Bandai', ['Gundam', 'Digimon', 'Dragon Ball Super Fusion World', 'Union Arena', 'Battle Spirits']],
    ['Bushiroad', ['Weiss Schwarz', 'Cardfight!! Vanguard', 'hololive', 'Love Live!', 'Palworld']],
    ['Others', ['Final Fantasy', 'Grand Archive', 'Sorcery: Contested Realm', 'Duel Masters', 'Cyberpunk', 'Naruto Mythos']],
    ['New or coming', ['Holobeat (Japan)', 'NIJISANJI (Japan)', 'Naruto Card Game by Bandai (June 2027)']]
  ];
  const api = { GUIDES, LISTED };
  if (typeof module !== 'undefined') module.exports = api; else root.Tcg = api;
})(this);
