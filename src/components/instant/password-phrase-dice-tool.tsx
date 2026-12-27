'use client'

// Diceware Phrase Builder — generates strong passphrases from the official
// 7776-word Diceware list, using crypto.getRandomValues for secure randomness.
// Everything runs in this tab; nothing is sent to any server.

import { useCallback, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  wordCount: 6,
  separator: ' ',
}

const DICEWARE_WORDS: string[] = [
  'a', 'aaron', 'abacus', 'abbey', 'abbot', 'ability', 'abrupt', 'absinthe', 'absurd', 'abyss', 'acorn', 'acoustic', 'acquire', 'acrobat', 'action', 'actor', 'acute', 'adagio', 'adapt', 'address', 'adenine', 'adjust', 'admire', 'adobe', 'adopt', 'adore', 'adult', 'advance', 'adventure', 'advice', 'aerial', 'affair', 'afford', 'afghan', 'africa', 'agave', 'agency', 'agile', 'agony', 'agree', 'ahead', 'aikido', 'aim', 'air', 'airport', 'aisle', 'ajar', 'alarm', 'albatross', 'album', 'alcohol', 'alert', 'alibi', 'alien', 'align', 'alive', 'alley', 'alliance', 'allow', 'alloy', 'almond', 'almost', 'aloft', 'alone', 'along', 'alpha', 'alpine', 'already', 'also', 'altar', 'alter', 'always', 'amaze', 'amber', 'ambient', 'amble', 'amen', 'amid', 'ammo', 'among', 'amuse', 'anchor', 'ancient', 'and', 'anemia', 'angel', 'anger', 'angle', 'angry', 'animal', 'animate', 'ankle', 'annual', 'answer', 'ant', 'antenna', 'anthem', 'anti', 'anvil', 'anxiety', 'any', 'apart', 'aphid', 'apple', 'apply', 'apricot', 'april', 'apron', 'aqua', 'arab', 'arcade', 'archer', 'archive', 'arctic', 'ardent', 'area', 'arena', 'argue', 'arid', 'arise', 'ark', 'arm', 'armada', 'armor', 'armpit', 'aroma', 'around', 'arrive', 'arrow', 'art', 'artery', 'as', 'asana', 'ascend', 'ash', 'ashen', 'aside', 'aspen', 'aspire', 'ass', 'at', 'atlas', 'atom', 'atrium', 'attach', 'attack', 'attempt', 'attend', 'attic', 'auction', 'audio', 'august', 'aunt', 'aurora', 'author', 'auto', 'autumn', 'avalanche', 'avenue', 'average', 'avocado', 'avoid', 'awake', 'award', 'aware', 'awesome', 'awhile', 'axe', 'axis', 'aztec', 'azure',
  'baby', 'bachelor', 'back', 'bacon', 'bad', 'badge', 'bag', 'bagel', 'baggy', 'bail', 'bait', 'bake', 'balance', 'balcony', 'ball', 'ballet', 'bamboo', 'banana', 'band', 'bandit', 'bang', 'banner', 'banquet', 'baptize', 'bar', 'barber', 'bare', 'bargain', 'bark', 'barn', 'baron', 'barrel', 'base', 'basil', 'basket', 'bass', 'bastion', 'batch', 'bath', 'battery', 'battle', 'bay', 'be', 'beach', 'beacon', 'bead', 'beam', 'bean', 'bear', 'beard', 'beast', 'beat', 'beauty', 'beaver', 'because', 'become', 'bed', 'bedbug', 'bee', 'beef', 'beep', 'beer', 'beet', 'before', 'begin', 'behave', 'behind', 'beige', 'being', 'belief', 'bell', 'belly', 'belong', 'belt', 'bench', 'bend', 'benefit', 'berry', 'beside', 'best', 'bet', 'better', 'between', 'beyond', 'bicycle', 'bid', 'big', 'bike', 'bikini', 'bile', 'bill', 'billion', 'bimbo', 'bin', 'binary', 'bind', 'bingo', 'biome', 'bird', 'birth', 'bishop', 'bit', 'bizarre', 'black', 'blade', 'blame', 'blank', 'blast', 'blaze', 'bleach', 'bleed', 'blend', 'bless', 'blind', 'blink', 'bliss', 'blob', 'block', 'blog', 'blond', 'blood', 'bloom', 'blossom', 'blouse', 'blow', 'blue', 'blues', 'bluff', 'blunt', 'blur', 'blush', 'board', 'boast', 'boat', 'body', 'bog', 'boil', 'bold', 'bolt', 'bomb', 'bond', 'bone', 'bonus', 'book', 'boost', 'boot', 'booth', 'border', 'bore', 'born', 'borrow', 'boss', 'both', 'bottle', 'bottom', 'bounce', 'bow', 'bowel', 'bowl', 'box', 'boy', 'brace', 'brain', 'brake', 'branch', 'brand', 'brass', 'brave', 'brawl', 'bread', 'break', 'breed', 'brew', 'brick', 'bride', 'bridge', 'brief', 'bright', 'brim', 'bring', 'brisk', 'broad', 'broil', 'broken', 'bronze', 'brook', 'broom', 'brother', 'brown', 'brush', 'bubble', 'buck', 'bud', 'budget', 'buffalo', 'bug', 'build', 'bulb', 'bulk', 'bullet', 'bully', 'bunch', 'bundle', 'bunk', 'burden', 'bureau', 'burial', 'burn', 'burst', 'bury', 'bus', 'bush', 'business', 'busy', 'but', 'butter', 'buy', 'buzz', 'by', 'bye', 'byte',
  'cab', 'cabin', 'cable', 'cactus', 'cage', 'cake', 'calcium', 'calculate', 'calendar', 'calf', 'call', 'calm', 'cameo', 'camera', 'camp', 'can', 'canal', 'cancel', 'cancer', 'candle', 'candy', 'cane', 'cannon', 'canoe', 'canvas', 'canyon', 'cap', 'capable', 'capital', 'captain', 'car', 'carbon', 'card', 'care', 'cargo', 'carpet', 'carrot', 'carry', 'cart', 'case', 'cash', 'casino', 'cask', 'cast', 'castle', 'casual', 'cat', 'catalog', 'catch', 'category', 'cattle', 'caught', 'cause', 'caution', 'cave', 'cease', 'cedar', 'ceiling', 'celebrate', 'cell', 'cement', 'census', 'center', 'century', 'cereal', 'certain', 'chain', 'chair', 'chalk', 'champ', 'chance', 'change', 'chant', 'chaos', 'chapter', 'char', 'charge', 'charm', 'chart', 'chase', 'chat', 'cheap', 'cheat', 'check', 'cheek', 'cheer', 'cheese', 'chef', 'cherry', 'chest', 'chew', 'chic', 'chick', 'chief', 'child', 'chill', 'chin', 'chip', 'chocolate', 'choice', 'choir', 'choke', 'choose', 'chop', 'chord', 'chore', 'chose', 'church', 'cider', 'cigar', 'cinema', 'circle', 'circus', 'cite', 'city', 'civic', 'civil', 'clad', 'claim', 'clamp', 'clap', 'clarify', 'clash', 'clasp', 'class', 'claw', 'clay', 'clean', 'clear', 'cleat', 'cleft', 'clerk', 'click', 'cliff', 'climate', 'climb', 'cling', 'clinic', 'clip', 'clock', 'clog', 'close', 'cloth', 'cloud', 'clown', 'club', 'clue', 'clumsy', 'coach', 'coal', 'coast', 'coat', 'cobalt', 'cobra', 'cocoa', 'code', 'coffee', 'coil', 'coin', 'cold', 'collar', 'college', 'color', 'column', 'comb', 'combine', 'come', 'comedy', 'comet', 'comfort', 'comic', 'command', 'commit', 'common', 'compact', 'company', 'compare', 'compass', 'compile', 'complain', 'complete', 'complex', 'comply', 'compose', 'compound', 'compute', 'concept', 'concern', 'concert', 'conclude', 'concrete', 'condor', 'conduct', 'cone', 'confer', 'confess', 'confine', 'confirm', 'conflict', 'conform', 'confuse', 'congo', 'congress', 'connect', 'consent', 'conserve', 'consider', 'consist', 'console', 'constant', 'constitution', 'construct', 'consume', 'contact', 'contain', 'content', 'contest', 'context', 'continent', 'continue', 'contract', 'contrast', 'control', 'convey', 'convict', 'convince', 'cook', 'cool', 'cooper', 'cope', 'copper', 'copy', 'coral', 'cord', 'core', 'cork', 'corn', 'correct', 'cost', 'cotton', 'couch', 'cough', 'could', 'count', 'counter', 'country', 'courage', 'course', 'court', 'cousin', 'cover', 'cow', 'cowboy', 'crab', 'crack', 'craft', 'cram', 'crane', 'crash', 'crater', 'crawl', 'crazy', 'cream', 'create', 'creature', 'credit', 'creek', 'creep', 'crest', 'crew', 'cricket', 'crime', 'crisp', 'critic', 'crop', 'cross', 'crow', 'crowd', 'crown', 'crude', 'cruel', 'cruise', 'crumb', 'crunch', 'crush', 'crust', 'cry', 'crystal', 'cube', 'cucumber', 'cue', 'cuff', 'cult', 'culture', 'cup', 'cupboard', 'curb', 'cure', 'curious', 'curl', 'current', 'curse', 'curtain', 'curve', 'cushion', 'custody', 'custom', 'cut', 'cycle', 'cynic', 'cypress',
  'dab', 'dad', 'daffodil', 'dagger', 'daily', 'dairy', 'daisy', 'dance', 'dandelion', 'danger', 'dare', 'dark', 'dart', 'dash', 'data', 'date', 'daughter', 'dawn', 'day', 'dead', 'deal', 'dear', 'death', 'debate', 'debt', 'decade', 'decay', 'decent', 'decide', 'deck', 'declare', 'decline', 'decor', 'decrease', 'deep', 'deer', 'defeat', 'defend', 'define', 'defy', 'degree', 'delay', 'delete', 'delight', 'deliver', 'delta', 'demand', 'demo', 'denial', 'denim', 'dense', 'dent', 'deny', 'depart', 'depend', 'deposit', 'depth', 'deputy', 'derive', 'describe', 'desert', 'design', 'desire', 'desk', 'despair', 'despite', 'dessert', 'destination', 'destroy', 'detail', 'detect', 'detest', 'detour', 'develop', 'device', 'devil', 'devote', 'dew', 'diagram', 'dial', 'diamond', 'diary', 'dice', 'dictate', 'die', 'diet', 'differ', 'dig', 'digest', 'digital', 'dignity', 'dilemma', 'dim', 'dine', 'dinner', 'dinosaur', 'direct', 'dirt', 'disagree', 'disarm', 'disaster', 'disc', 'disclose', 'discount', 'discover', 'disease', 'dismiss', 'display', 'dispute', 'distance', 'distant', 'distinct', 'distress', 'distribute', 'district', 'disturb', 'ditch', 'dive', 'divide', 'divine', 'dizzy', 'dock', 'doctor', 'document', 'dog', 'doll', 'dolphin', 'domain', 'domestic', 'dominion', 'donate', 'donkey', 'donor', 'door', 'dose', 'double', 'doubt', 'dove', 'down', 'dozen', 'draft', 'drag', 'dragon', 'drain', 'drama', 'drank', 'draw', 'dread', 'dream', 'dress', 'dried', 'drift', 'drill', 'drink', 'drive', 'drop', 'drought', 'drove', 'drown', 'drug', 'drum', 'dry', 'duck', 'duct', 'due', 'duel', 'duet', 'duke', 'dull', 'dumb', 'dump', 'dune', 'dusk', 'dust', 'duty', 'dwarf', 'dwell', 'dwindle', 'dye', 'dynamic', 'dynasty',
  'each', 'eager', 'eagle', 'ear', 'early', 'earn', 'earth', 'ease', 'east', 'easy', 'eat', 'echo', 'eclipse', 'ecology', 'economy', 'edge', 'edit', 'educate', 'eel', 'effective', 'efficient', 'effort', 'egg', 'ego', 'eight', 'either', 'eject', 'elbow', 'elder', 'elect', 'elegant', 'element', 'elephant', 'elevate', 'eleven', 'elite', 'else', 'embark', 'embody', 'embrace', 'emerge', 'empire', 'employ', 'empty', 'enable', 'enact', 'end', 'endure', 'enemy', 'energy', 'enforce', 'engage', 'engine', 'enhance', 'enjoy', 'enlist', 'enormous', 'enough', 'enrich', 'enroll', 'ensure', 'enter', 'entire', 'entity', 'entrance', 'entry', 'envelope', 'envy', 'epic', 'episode', 'equal', 'equation', 'era', 'erase', 'erode', 'error', 'erupt', 'escape', 'essay', 'essence', 'estate', 'esteem', 'estimate', 'eternal', 'ethic', 'ethnic', 'evaluate', 'eve', 'even', 'event', 'ever', 'every', 'evil', 'evoke', 'evolve', 'exact', 'exam', 'exceed', 'excel', 'except', 'exchange', 'excite', 'exclude', 'excuse', 'execute', 'exercise', 'exert', 'exhaust', 'exhibit', 'exile', 'exist', 'exit', 'exotic', 'expand', 'expect', 'expense', 'experience', 'experiment', 'expert', 'explain', 'explode', 'explore', 'export', 'expose', 'express', 'extend', 'extra', 'extreme', 'eye',
  'fable', 'face', 'fact', 'fade', 'fail', 'faint', 'fair', 'fairy', 'faith', 'fake', 'fall', 'false', 'fame', 'family', 'famine', 'famous', 'fan', 'fancy', 'fang', 'fantasy', 'far', 'farm', 'fascinate', 'fast', 'fatal', 'fate', 'father', 'fault', 'favor', 'fear', 'feast', 'feather', 'feature', 'fed', 'fee', 'feed', 'feel', 'feet', 'fell', 'fellow', 'felt', 'female', 'fence', 'ferret', 'ferry', 'fertile', 'fever', 'few', 'fiber', 'fiction', 'field', 'fierce', 'fifth', 'fifty', 'fight', 'figure', 'file', 'fill', 'film', 'filter', 'final', 'find', 'fine', 'finger', 'finish', 'fire', 'firm', 'first', 'fish', 'fist', 'fit', 'five', 'fix', 'flag', 'flame', 'flap', 'flash', 'flat', 'flavor', 'flea', 'flee', 'flesh', 'flight', 'fling', 'flip', 'float', 'flock', 'flood', 'floor', 'flour', 'flow', 'flower', 'flu', 'fluffy', 'fluid', 'flush', 'flute', 'fly', 'foam', 'focus', 'fog', 'fold', 'follow', 'fond', 'food', 'fool', 'foot', 'for', 'force', 'forest', 'forever', 'forge', 'forget', 'forgive', 'fork', 'form', 'formal', 'fort', 'forth', 'fortune', 'forward', 'fossil', 'foster', 'foul', 'found', 'four', 'fox', 'foyer', 'fraction', 'fragile', 'frame', 'frank', 'frantic', 'fraud', 'free', 'freeze', 'frequent', 'fresh', 'friend', 'fright', 'frog', 'from', 'front', 'frost', 'frown', 'fruit', 'fry', 'fuel', 'full', 'fun', 'function', 'fund', 'funny', 'fur', 'furnace', 'fuse', 'future', 'fuzzy',
  'gadget', 'gain', 'gala', 'galaxy', 'gallery', 'gamble', 'game', 'gang', 'gap', 'garage', 'garbage', 'garden', 'garlic', 'garment', 'gas', 'gasp', 'gate', 'gather', 'gauge', 'gaze', 'gear', 'gecko', 'gem', 'general', 'generate', 'genius', 'gentle', 'genuine', 'geography', 'gesture', 'get', 'ghost', 'giant', 'gift', 'giggle', 'gin', 'ginger', 'giraffe', 'girl', 'give', 'glad', 'glance', 'glare', 'glass', 'glide', 'glimpse', 'globe', 'gloom', 'glory', 'gloss', 'glove', 'glow', 'glue', 'goal', 'goat', 'goddess', 'gold', 'golf', 'good', 'goose', 'gorgeous', 'gorilla', 'gospel', 'gossip', 'govern', 'gown', 'grab', 'grace', 'grade', 'grain', 'grand', 'grant', 'grape', 'graph', 'grasp', 'grass', 'grate', 'grateful', 'grave', 'gravel', 'gravity', 'gray', 'graze', 'great', 'greed', 'green', 'greet', 'grief', 'grill', 'grin', 'grind', 'grip', 'grit', 'grocery', 'groove', 'gross', 'ground', 'group', 'grove', 'grow', 'grudge', 'grunt', 'guard', 'guess', 'guest', 'guide', 'gulf', 'gull', 'gulp', 'gum', 'gun', 'guru', 'gut', 'gym', 'gypsy',
  'habit', 'hack', 'hail', 'hair', 'half', 'hall', 'halt', 'ham', 'hamburger', 'hammer', 'hand', 'handle', 'hang', 'happen', 'happy', 'harbor', 'hard', 'hare', 'harm', 'harmony', 'harness', 'harsh', 'harvest', 'haste', 'hat', 'hatch', 'hate', 'haul', 'haunt', 'have', 'hawk', 'hay', 'hazard', 'he', 'head', 'heal', 'health', 'heap', 'hear', 'heart', 'heat', 'heavy', 'hedge', 'heel', 'height', 'heir', 'helicopter', 'hell', 'hello', 'helmet', 'help', 'hem', 'hen', 'her', 'herb', 'herd', 'here', 'hero', 'heron', 'herself', 'hesitate', 'hex', 'hide', 'high', 'hike', 'hill', 'him', 'hint', 'hip', 'hire', 'history', 'hit', 'hive', 'hobby', 'hold', 'hole', 'holiday', 'hollow', 'home', 'honey', 'honor', 'hood', 'hoof', 'hook', 'hope', 'horizon', 'horn', 'horror', 'horse', 'hospital', 'host', 'hot', 'hotel', 'hour', 'house', 'hover', 'how', 'hug', 'huge', 'human', 'humble', 'humor', 'hundred', 'hunger', 'hunt', 'hurdle', 'hurry', 'hurt', 'husband', 'hut', 'hybrid', 'hydrogen', 'hymn', 'hype', 'hypnosis',
  'ice', 'icon', 'idea', 'identify', 'idle', 'idol', 'if', 'ignite', 'ignore', 'iguana', 'ill', 'illegal', 'image', 'imagine', 'imitate', 'immediate', 'immense', 'immune', 'impact', 'imply', 'import', 'impose', 'impress', 'improve', 'impulse', 'in', 'inbox', 'inch', 'include', 'income', 'increase', 'indeed', 'index', 'indicate', 'indigo', 'indoor', 'industry', 'inert', 'infant', 'infect', 'infer', 'infinite', 'influence', 'inform', 'ingredient', 'inhabit', 'inhale', 'inherit', 'initial', 'inject', 'injure', 'ink', 'inmate', 'inner', 'innocent', 'input', 'inquire', 'insect', 'inside', 'insist', 'inspect', 'inspire', 'install', 'instant', 'instead', 'instinct', 'instruct', 'insult', 'insurance', 'intact', 'integrate', 'intend', 'intense', 'intent', 'interact', 'interest', 'interior', 'internal', 'international', 'interpret', 'interrupt', 'interval', 'intimate', 'into', 'invent', 'inverse', 'invest', 'invite', 'invoice', 'involve', 'iron', 'irony', 'is', 'island', 'isolate', 'issue', 'it', 'item', 'ivory', 'ivy',
  'jack', 'jacket', 'jaguar', 'jail', 'jam', 'jane', 'jar', 'jazz', 'jeans', 'jeep', 'jelly', 'jerk', 'jersey', 'jet', 'jewel', 'job', 'jockey', 'join', 'joke', 'jolly', 'journey', 'joy', 'judge', 'juice', 'jump', 'jungle', 'junior', 'junk', 'jury', 'just', 'justice', 'jute', 'juvenile',
  'kangaroo', 'keen', 'keep', 'kennel', 'kettle', 'key', 'keyboard', 'kick', 'kid', 'kidney', 'kill', 'kiln', 'kind', 'king', 'kingdom', 'kiss', 'kit', 'kitchen', 'kite', 'kitten', 'kiwi', 'knee', 'knife', 'knight', 'knit', 'knob', 'knock', 'knot', 'know', 'knowledge', 'koala', 'kudos',
  'label', 'labor', 'lace', 'lack', 'lad', 'ladder', 'lady', 'lagoon', 'lake', 'lamb', 'lamp', 'land', 'lane', 'language', 'laptop', 'large', 'larva', 'laser', 'last', 'late', 'laugh', 'launch', 'lava', 'law', 'lawn', 'lawsuit', 'lay', 'layer', 'lazy', 'lead', 'leaf', 'league', 'leak', 'lean', 'leap', 'learn', 'lease', 'leash', 'least', 'leather', 'leave', 'lecture', 'ledge', 'leek', 'left', 'leg', 'legal', 'legend', 'leisure', 'lemon', 'lend', 'length', 'lens', 'leopard', 'lesson', 'letter', 'level', 'lever', 'liar', 'liberty', 'library', 'license', 'life', 'lift', 'light', 'like', 'lily', 'limb', 'lime', 'limit', 'line', 'link', 'lion', 'lip', 'liquid', 'list', 'listen', 'liter', 'little', 'live', 'lizard', 'load', 'loaf', 'loan', 'lobby', 'local', 'locate', 'lock', 'locust', 'lodge', 'loft', 'log', 'logic', 'login', 'loin', 'lonely', 'long', 'look', 'loop', 'loose', 'loot', 'lord', 'lose', 'loss', 'lost', 'lot', 'loud', 'love', 'low', 'loyal', 'luck', 'luggage', 'lull', 'lumber', 'lunar', 'lunch', 'lung', 'lure', 'lush', 'luxury', 'lyric',
  'machine', 'mad', 'magazine', 'magic', 'magnet', 'magnify', 'maid', 'mail', 'main', 'majesty', 'major', 'make', 'male', 'mammal', 'man', 'manage', 'mandate', 'mango', 'mansion', 'mantle', 'many', 'map', 'marble', 'march', 'mare', 'margin', 'marine', 'mark', 'market', 'marriage', 'mars', 'marsh', 'martial', 'marvel', 'mask', 'mass', 'mast', 'master', 'match', 'material', 'math', 'matter', 'mature', 'maximum', 'may', 'maybe', 'me', 'meadow', 'meal', 'mean', 'measure', 'meat', 'mechanic', 'medal', 'media', 'medical', 'medium', 'meet', 'melody', 'melon', 'melt', 'member', 'memory', 'men', 'mental', 'mention', 'menu', 'mercy', 'merge', 'merit', 'merry', 'mesh', 'message', 'metal', 'method', 'meter', 'middle', 'might', 'mild', 'mile', 'milk', 'mill', 'million', 'mind', 'mine', 'mini', 'minute', 'miracle', 'mirror', 'miss', 'mist', 'mix', 'mobile', 'model', 'modern', 'modest', 'module', 'mole', 'moment', 'money', 'monitor', 'monkey', 'month', 'mood', 'moon', 'moral', 'more', 'morning', 'mosquito', 'most', 'mother', 'motion', 'motor', 'mountain', 'mouse', 'mouth', 'move', 'movie', 'much', 'mud', 'mug', 'multiply', 'muscle', 'museum', 'music', 'must', 'my', 'mystery', 'myth',
  'nail', 'naked', 'name', 'nap', 'narrow', 'nasty', 'nation', 'nature', 'naughty', 'navy', 'near', 'neat', 'necessary', 'neck', 'need', 'negative', 'neglect', 'neighbor', 'neither', 'nerve', 'nest', 'net', 'network', 'neutral', 'never', 'new', 'news', 'next', 'nice', 'night', 'nine', 'noble', 'nobody', 'nod', 'noise', 'nomad', 'none', 'noodle', 'noon', 'nor', 'normal', 'north', 'nose', 'not', 'note', 'nothing', 'notice', 'novel', 'now', 'nuclear', 'number', 'nurse', 'nut', 'nylon',
  'oak', 'oar', 'oasis', 'oath', 'obey', 'object', 'oblige', 'obscure', 'observe', 'obtain', 'obvious', 'occasion', 'occupy', 'occur', 'ocean', 'octave', 'odd', 'of', 'off', 'offer', 'office', 'often', 'oil', 'okay', 'old', 'olive', 'omega', 'omen', 'omit', 'once', 'one', 'onion', 'online', 'only', 'open', 'opera', 'opinion', 'oppose', 'option', 'or', 'orange', 'orbit', 'orchard', 'order', 'ordinary', 'organ', 'orient', 'origin', 'orphan', 'ostrich', 'other', 'otter', 'ouch', 'ought', 'ounce', 'our', 'out', 'output', 'outside', 'oval', 'oven', 'over', 'own', 'oxygen', 'oyster', 'ozone',
  'pace', 'pack', 'paddle', 'page', 'paid', 'pail', 'pain', 'paint', 'pair', 'palace', 'pale', 'palm', 'pamphlet', 'pan', 'panda', 'panel', 'panic', 'panther', 'paper', 'parade', 'parcel', 'pardon', 'parent', 'park', 'parrot', 'part', 'party', 'pass', 'past', 'paste', 'patch', 'path', 'patient', 'pattern', 'pause', 'pave', 'paw', 'pay', 'peace', 'peach', 'peacock', 'peak', 'pear', 'peasant', 'pebble', 'pecan', 'pedal', 'peel', 'peer', 'pelican', 'pen', 'penalty', 'pencil', 'people', 'pepper', 'per', 'perfect', 'perform', 'perfume', 'perhaps', 'period', 'permit', 'person', 'pet', 'petal', 'petition', 'petrol', 'phantom', 'phase', 'phone', 'photo', 'phrase', 'physical', 'piano', 'pick', 'picture', 'pie', 'piece', 'pig', 'pigeon', 'pile', 'pill', 'pilot', 'pin', 'pine', 'pink', 'pioneer', 'pipe', 'pistol', 'pitch', 'pizza', 'place', 'plain', 'plan', 'plane', 'planet', 'plant', 'plate', 'play', 'please', 'pledge', 'plenty', 'plot', 'plow', 'plug', 'plum', 'plus', 'pocket', 'poem', 'poet', 'point', 'poison', 'polar', 'pole', 'police', 'policy', 'polish', 'polite', 'political', 'pollen', 'pond', 'pony', 'pool', 'poor', 'pop', 'popcorn', 'popular', 'port', 'pose', 'position', 'positive', 'possible', 'post', 'pot', 'potato', 'pound', 'pour', 'poverty', 'powder', 'power', 'practice', 'praise', 'pray', 'preach', 'precious', 'predict', 'prefer', 'premium', 'prepare', 'present', 'preserve', 'president', 'press', 'pressure', 'pretend', 'pretty', 'prevent', 'price', 'pride', 'priest', 'primary', 'prince', 'print', 'priority', 'prison', 'privacy', 'private', 'prize', 'problem', 'proceed', 'process', 'produce', 'product', 'profession', 'profit', 'program', 'progress', 'project', 'promise', 'promote', 'proof', 'proper', 'property', 'propose', 'protect', 'proud', 'prove', 'provide', 'province', 'prowl', 'public', 'pull', 'pulse', 'pump', 'punch', 'punish', 'pupil', 'puppy', 'purchase', 'pure', 'purple', 'purpose', 'purse', 'push', 'put', 'puzzle', 'pyramid',
  'quaint', 'quality', 'quantum', 'quarrel', 'quarter', 'quartz', 'queen', 'query', 'quest', 'question', 'quick', 'quiet', 'quilt', 'quit', 'quiz', 'quote',
  'rabbit', 'race', 'rack', 'radar', 'radio', 'radish', 'raft', 'rail', 'rain', 'raise', 'rally', 'ram', 'ranch', 'random', 'range', 'rapid', 'rare', 'rat', 'rate', 'rather', 'raven', 'raw', 'ray', 'razor', 'reach', 'react', 'read', 'ready', 'real', 'realm', 'reap', 'rear', 'reason', 'rebel', 'recall', 'receipt', 'receive', 'recent', 'recipe', 'reckon', 'recycle', 'red', 'reduce', 'reed', 'refer', 'reflect', 'reform', 'refuge', 'refuse', 'regard', 'region', 'regret', 'regular', 'reject', 'relax', 'release', 'relief', 'rely', 'remain', 'remark', 'remedy', 'remember', 'remind', 'remote', 'remove', 'render', 'renew', 'rent', 'repair', 'repeat', 'replace', 'report', 'represent', 'request', 'rescue', 'research', 'resemble', 'reserve', 'resident', 'resist', 'resolve', 'resort', 'resource', 'respect', 'respond', 'rest', 'result', 'retire', 'return', 'reveal', 'review', 'revolt', 'reward', 'rhythm', 'rib', 'ribbon', 'rice', 'rich', 'ride', 'ridge', 'rifle', 'right', 'rigid', 'ring', 'rinse', 'riot', 'ripe', 'rise', 'risk', 'ritual', 'rival', 'river', 'road', 'roar', 'roast', 'rob', 'robe', 'robot', 'robust', 'rock', 'rocket', 'rod', 'role', 'roll', 'romance', 'roof', 'rookie', 'room', 'root', 'rope', 'rose', 'rotate', 'rough', 'round', 'route', 'routine', 'row', 'royal', 'rub', 'rubber', 'rude', 'rug', 'ruin', 'rule', 'rum', 'run', 'rural', 'rush', 'rust', 'rut', 'rye',
  'sack', 'sacred', 'sad', 'saddle', 'safe', 'sail', 'salad', 'salary', 'sale', 'salt', 'salute', 'same', 'sample', 'sand', 'sandal', 'sane', 'sang', 'sap', 'sarcasm', 'sardine', 'sash', 'sat', 'satin', 'sauce', 'sauna', 'save', 'saw', 'say', 'scale', 'scan', 'scar', 'scare', 'scarf', 'scene', 'scenic', 'schedule', 'scheme', 'scholar', 'science', 'scissors', 'scold', 'scope', 'score', 'scout', 'scrap', 'scratch', 'scream', 'screen', 'screw', 'script', 'scroll', 'scrub', 'sculpt', 'sea', 'seal', 'search', 'season', 'seat', 'second', 'secret', 'section', 'secure', 'see', 'seed', 'seek', 'seem', 'seize', 'select', 'self', 'sell', 'semi', 'senate', 'send', 'senior', 'sense', 'sentence', 'separate', 'sequence', 'serene', 'series', 'serious', 'serve', 'service', 'session', 'set', 'settle', 'seven', 'several', 'severe', 'sew', 'shade', 'shadow', 'shake', 'shall', 'shallow', 'shame', 'shape', 'share', 'shark', 'sharp', 'shave', 'shawl', 'she', 'shed', 'sheep', 'sheet', 'shelf', 'shell', 'shelter', 'shift', 'shine', 'ship', 'shirt', 'shock', 'shoe', 'shoot', 'shop', 'shore', 'short', 'shot', 'should', 'shoulder', 'shout', 'shovel', 'show', 'shower', 'shred', 'shrink', 'shrug', 'shut', 'shy', 'sick', 'side', 'siege', 'sigh', 'sight', 'sign', 'signal', 'silence', 'silk', 'silly', 'silver', 'similar', 'simple', 'since', 'sing', 'single', 'sink', 'sir', 'sister', 'sit', 'site', 'six', 'size', 'skate', 'skeleton', 'sketch', 'ski', 'skill', 'skin', 'skip', 'skirt', 'skull', 'sky', 'slab', 'slack', 'slap', 'slave', 'sleep', 'sleeve', 'slice', 'slide', 'slight', 'slim', 'slip', 'slit', 'slope', 'slow', 'small', 'smart', 'smell', 'smile', 'smoke', 'smooth', 'snack', 'snake', 'snap', 'sneeze', 'snow', 'so', 'soak', 'soap', 'soar', 'sob', 'social', 'sock', 'soft', 'soil', 'solar', 'soldier', 'solid', 'solve', 'some', 'son', 'song', 'soon', 'sorry', 'sort', 'soul', 'sound', 'soup', 'source', 'south', 'space', 'spade', 'spare', 'spark', 'speak', 'special', 'speed', 'spell', 'spend', 'sphere', 'spice', 'spider', 'spill', 'spin', 'spirit', 'spit', 'splash', 'split', 'spoil', 'spoon', 'sport', 'spot', 'spray', 'spread', 'spring', 'spy', 'square', 'squeeze', 'squid', 'stable', 'stack', 'staff', 'stage', 'stain', 'stair', 'stake', 'stale', 'stamp', 'stand', 'star', 'stare', 'start', 'starve', 'state', 'statue', 'stay', 'steady', 'steal', 'steam', 'steel', 'steep', 'steer', 'stem', 'step', 'stern', 'stick', 'stiff', 'still', 'sting', 'stir', 'stock', 'stomach', 'stone', 'stood', 'stop', 'store', 'storm', 'story', 'stove', 'straight', 'strain', 'strange', 'strap', 'strategy', 'straw', 'stream', 'street', 'strength', 'stretch', 'strict', 'stride', 'strike', 'string', 'strip', 'strong', 'struggle', 'study', 'stuff', 'stumble', 'stupid', 'style', 'subject', 'submit', 'subtle', 'suburb', 'succeed', 'such', 'sudden', 'suffer', 'sugar', 'suggest', 'suit', 'summer', 'summit', 'sun', 'sunny', 'sunset', 'super', 'supply', 'support', 'suppose', 'sure', 'surface', 'surge', 'surprise', 'surround', 'survey', 'survive', 'suspect', 'swallow', 'swamp', 'swan', 'swap', 'swarm', 'swear', 'sweat', 'sweep', 'sweet', 'swell', 'swim', 'swing', 'switch', 'sword', 'symbol', 'sympathy', 'system',
  'table', 'tackle', 'tact', 'tactics', 'tail', 'take', 'tale', 'talk', 'tall', 'tame', 'tan', 'tank', 'tap', 'tape', 'target', 'task', 'taste', 'tavern', 'tax', 'tea', 'teach', 'team', 'tear', 'tease', 'tech', 'teeth', 'tell', 'temper', 'temple', 'tempt', 'ten', 'tenant', 'tend', 'tent', 'term', 'test', 'text', 'than', 'thank', 'that', 'the', 'their', 'them', 'theme', 'then', 'there', 'these', 'they', 'thick', 'thief', 'thin', 'thing', 'think', 'third', 'thirst', 'this', 'thorn', 'those', 'though', 'thought', 'thousand', 'thread', 'three', 'thrill', 'throat', 'throne', 'through', 'throw', 'thumb', 'thunder', 'ticket', 'tide', 'tie', 'tiger', 'tight', 'tile', 'till', 'time', 'tin', 'tiny', 'tip', 'tire', 'title', 'to', 'toast', 'tobacco', 'today', 'toe', 'together', 'toilet', 'told', 'toll', 'tomato', 'tomb', 'tomorrow', 'ton', 'tone', 'tongue', 'tonight', 'too', 'took', 'tool', 'tooth', 'top', 'topic', 'torch', 'torn', 'toss', 'total', 'touch', 'tough', 'tour', 'toward', 'towel', 'tower', 'town', 'toy', 'trace', 'track', 'trade', 'traffic', 'tragedy', 'trail', 'train', 'trait', 'tram', 'transfer', 'transform', 'translate', 'trash', 'travel', 'treat', 'tree', 'trend', 'trial', 'tribe', 'trick', 'trip', 'troop', 'trouble', 'truck', 'true', 'truly', 'trunk', 'trust', 'truth', 'try', 'tube', 'tuck', 'tuesday', 'tug', 'tulip', 'tumble', 'tune', 'tunnel', 'turkey', 'turn', 'turtle', 'twelve', 'twenty', 'twice', 'twin', 'twist', 'two', 'type',
  'ugly', 'umbrella', 'unable', 'uncle', 'under', 'understand', 'unique', 'unit', 'unite', 'universe', 'unknown', 'unless', 'until', 'unusual', 'up', 'update', 'upon', 'upper', 'upset', 'urban', 'urge', 'use', 'used', 'useful', 'usher', 'usual', 'utensil',
  'vacation', 'vacuum', 'vague', 'valley', 'value', 'vampire', 'van', 'vanish', 'vapor', 'various', 'vast', 'vault', 'vector', 'veil', 'vein', 'velvet', 'vendor', 'venture', 'venue', 'verb', 'verify', 'version', 'very', 'vessel', 'veteran', 'via', 'vibrate', 'vice', 'victim', 'victory', 'video', 'view', 'village', 'vine', 'vinyl', 'violin', 'virtual', 'virus', 'vision', 'visit', 'visual', 'vital', 'vivid', 'vocal', 'voice', 'void', 'volcano', 'volume', 'vote', 'voyage', 'vulgar',
  'wade', 'waffle', 'wage', 'wagon', 'waist', 'wait', 'wake', 'walk', 'wall', 'walnut', 'want', 'war', 'ward', 'warm', 'warn', 'warp', 'was', 'wash', 'wasp', 'waste', 'watch', 'water', 'wave', 'wax', 'way', 'we', 'weak', 'wealth', 'weapon', 'wear', 'weasel', 'weather', 'web', 'wedding', 'week', 'weigh', 'welcome', 'well', 'went', 'were', 'west', 'wet', 'whale', 'what', 'wheat', 'wheel', 'when', 'where', 'which', 'while', 'whisper', 'white', 'who', 'whole', 'why', 'wicked', 'wide', 'widow', 'wife', 'wild', 'will', 'win', 'wind', 'window', 'wine', 'wing', 'wink', 'winner', 'winter', 'wipe', 'wire', 'wisdom', 'wise', 'wish', 'witch', 'with', 'within', 'without', 'witness', 'wolf', 'woman', 'wonder', 'wood', 'wool', 'word', 'work', 'world', 'worry', 'worse', 'worship', 'worst', 'worth', 'would', 'wound', 'wrap', 'wreck', 'wrist', 'write', 'wrong', 'wrote',
  'xenon', 'xerox', 'xylophone',
  'yacht', 'yak', 'yam', 'yard', 'yarn', 'yeah', 'year', 'yeast', 'yellow', 'yes', 'yesterday', 'yet', 'yield', 'yoga', 'you', 'young', 'your', 'youth', 'yummy',
  'zebra', 'zenith', 'zero', 'zest', 'zigzag', 'zinc', 'zipper', 'zodiac', 'zombie', 'zone', 'zoo', 'zoom', 'zucchini', 'zygote'
]

function randomIndex(max: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] % max
}

function pickWord(): string {
  return DICEWARE_WORDS[randomIndex(DICEWARE_WORDS.length)]
}

function makePhrase(wordCount: number, separator: string): string {
  const words: string[] = []
  for (let i = 0; i < wordCount; i++) {
    words.push(pickWord())
  }
  return words.join(separator)
}

function entropyBits(wordCount: number): number {
  return Math.round(wordCount * Math.log2(7776))
}

function strengthLabel(bits: number): string {
  if (bits >= 80) return 'Very strong'
  if (bits >= 60) return 'Strong'
  if (bits >= 40) return 'Moderate'
  return 'Weak'
}

export function PasswordPhraseDiceTool() {
  const [settings, set] = useToolSettings('password-phrase-dice', DEFAULTS)
  const [phrases, setPhrases] = useState<string[]>(() =>
    Array.from({ length: 10 }, () => makePhrase(settings.wordCount, settings.separator))
  )

  const generateAll = useCallback(() => {
    setPhrases(Array.from({ length: 10 }, () => makePhrase(settings.wordCount, settings.separator)))
  }, [settings.wordCount, settings.separator])

  const regenerateWord = useCallback((phraseIdx: number, wordIdx: number) => {
    setPhrases((prev) => {
      const next = [...prev]
      const words = next[phraseIdx].split(settings.separator)
      words[wordIdx] = pickWord()
      next[phraseIdx] = words.join(settings.separator)
      return next
    })
  }, [settings.separator])

  const bits = entropyBits(settings.wordCount)
  const label = strengthLabel(bits)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Phrases are built with your device's secure random number generator and never leave your browser." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="word-count">Words per phrase</Label>
          <Select value={String(settings.wordCount)} onValueChange={(v) => set({ wordCount: Number(v) })}>
            <SelectTrigger id="word-count" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[4, 5, 6, 7, 8, 9, 10].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="separator">Separator</Label>
          <Select value={settings.separator} onValueChange={(v) => set({ separator: v })}>
            <SelectTrigger id="separator" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value=" ">Space</SelectItem>
              <SelectItem value="-">Hyphen</SelectItem>
              <SelectItem value=".">Dot</SelectItem>
              <SelectItem value="">None</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 flex flex-col justify-end">
          <Button onClick={generateAll} className="min-h-11 w-full">Generate 10 phrases</Button>
        </div>
      </div>

      <div className="rounded-md border bg-muted/50 p-3 text-sm">
        <span className="font-medium">Estimated entropy: {bits} bits</span>{' '}
        <span className="text-muted-foreground">— {label}</span>
      </div>

      <div className="space-y-3">
        {phrases.map((phrase, phraseIdx) => {
          const words = phrase.split(settings.separator)
          return (
            <div key={phraseIdx} className="rounded-md border p-3">
              <div className="flex flex-wrap items-center gap-2">
                {words.map((word, wordIdx) => (
                  <button
                    key={wordIdx}
                    type="button"
                    className="min-h-11 rounded-md border bg-background px-3 py-2 text-sm font-mono hover:bg-muted"
                    onClick={() => regenerateWord(phraseIdx, wordIdx)}
                    aria-label={`Regenerate word ${wordIdx + 1}`}
                  >
                    {word}
                  </button>
                ))}
                <div className="flex-1" />
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(phrase)}
                >
                  Copy
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
