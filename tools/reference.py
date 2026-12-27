"""Spielt Zufallspartien mit dem Original (Python) und schreibt Lagen, Merkmale und Bewertungen als Vergleich. Aufruf: reference.py <SkatZero> <onnx> <ziel.json>"""
import sys, json, copy, numpy as np, onnxruntime as ort
sys.path.insert(0, sys.argv[1])
from skatzero.env.skat import SkatEnv
from skatzero.env.feature_transformations import convert_action_id_to_card
rng = np.random.RandomState(5); out = []
for g in 'DGN':
    S = [ort.InferenceSession(f'{sys.argv[2]}/{g}_{i}.onnx') for i in range(3)]
    def ev(st, i):
        a = np.array(list(st['legal_actions'].values()), np.float32); n = len(a)
        return S[i].run(None, {'obs': np.repeat(st['obs'][None].astype(np.float32), n, 0), 'history': np.repeat(st['history'][None].astype(np.float32), n, 0), 'actions': a})[0]
    for seed in range(40):
        env = SkatEnv(seed=1000 + seed, gametype=g); st, p = env.reset()
        def rec(st, i):
            v = ev(st, i); r = st['raw_obs']; keep = ['current_hand','others_hand','trick','trump','skat','trace','played_cards','points','bids','bid_jacks','blind_hand','open_hand','drueck','pos','self','actions','soloplayer_open_cards']
            d = {k: copy.deepcopy(r[k]) for k in keep}; d['trick'] = [[0, c[1]] for c in r['trick']]
            out.append({'g': g, 'i': i, 'st': d, 'obs': ''.join(str(int(x)) for x in st['obs']), 'hist': ''.join(str(int(x)) for x in st['history'].flatten()), 'v': [round(float(x), 3) for x in v]})
            keys = list(st['legal_actions'].keys()); return keys[int(np.argmax(v))] if rng.rand() > .15 else keys[rng.randint(len(keys))]
        if not env.game.round.blind_hand:
            env.game.state = env.game.get_state(0); a = rec(env.extract_state(env.game.state), 0)
            st = env.extract_state(env.game.druecken(env.decode_action(a)))
        while not env.is_over(): st, p = env.step(rec(st, p))
json.dump(out, open(sys.argv[3], 'w'), default=lambda o: int(o) if isinstance(o, (np.integer, np.bool_)) else str(o)); print(len(out))
