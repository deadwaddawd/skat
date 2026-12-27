"""ONNX-Modelle von SkatZero -> kleine Dateien, Base64 als .txt, weil manche Hoster .bin nicht ausliefern (8 Bit je Gewicht, eine Skala je Spalte; LSTM und Bias 32 Bit).
Aufruf: python convert.py <onnx-ordner> <ziel-ordner>
Datei: int32 nIn, dann LSTM W(105x512) R(128x512) B(512) f32, dann je Schicht: Skala f32[nIn], Bias f32[nOut]; danach alle int8-Gewichte."""
import sys, io, base64, numpy as np, onnx
from onnx import numpy_helper as nh
for n in [a+'_'+b for a in 'DGN' for b in '012']:
    w = {i.name: nh.to_array(i) for i in onnx.load(f'{sys.argv[1]}/{n}.onnx').graph.initializer}
    f = [w['onnx::LSTM_141'][0].T, w['onnx::LSTM_142'][0].T, (w['onnx::LSTM_143'][0][:512] + w['onnx::LSTM_143'][0][512:])]
    q = []
    for l in range(0, 12, 2):
        W = w[f'fc_layers.{l}.weight'].T; s = np.abs(W).max(1) / 127; s[s == 0] = 1
        f += [s, w[f'fc_layers.{l}.bias']]; q.append(np.round(W / s[:, None]).astype(np.int8))
    with io.BytesIO() as o:
        o.write(np.int32([q[0].shape[0]]).tobytes())
        for a in f: o.write(np.ascontiguousarray(a, np.float32).tobytes())
        for a in q: o.write(a.tobytes())
        open(f'{sys.argv[2]}/{n}.txt', 'w').write(base64.b64encode(o.getvalue()).decode())
