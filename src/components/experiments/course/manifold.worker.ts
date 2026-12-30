import { manifold } from "@/lib/ml/manifold";
self.onmessage = (e: MessageEvent<Record<string, number>>) => self.postMessage(manifold(e.data));
