/* Where saves live. The game only ever talks to PBStore, so moving from Claude hosting to a phone app means
   adding one remote adapter here (for example iCloud) and nothing else in the game changes.

   A remote adapter is: { name, read(): Promise<string|null>, write(json, meta): Promise, clear(): Promise }.
   read() resolves to the saved JSON text, or null when the account is known to be empty, and rejects when
   it cannot tell (offline, cached answer), so the game never mistakes "could not check" for "nothing saved". */
(function (root) {
  'use strict';
  const KEY = 'paintball-manager-v1';
  const PBStore = {
    key: KEY,
    loadLocal() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
    saveLocal(obj) { try { localStorage.setItem(KEY, JSON.stringify(obj)); return true; } catch (e) { return false; } },
    clearLocal() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } },
    backup(obj) { try { localStorage.setItem(KEY + '-backup', JSON.stringify(obj)); } catch (e) { /* ignore */ } },
    remotes: [],
    // Quick yes/no with no waiting: is there any remote worth checking on this device?
    mayHaveRemote() { return !!(root.claude && root.claude.use); },
    // Try each remote in order and use the first one this device can reach. Resolves to an adapter or null.
    async connect() {
      for (const make of PBStore.remotes) {
        try { const r = await make(); if (r) return r; } catch (e) { /* try the next one */ }
      }
      return null;
    }
  };

  // Claude account: a private record per signed-in person, available only while the game is hosted on Claude.
  PBStore.remotes.push(async function claudeAccount() {
    const use = root.claude && root.claude.use;
    if (!use) return null;
    const both = await Promise.all([use('db'), use('user')]);
    const db = both[0], user = both[1];
    const id = db && user ? await user.id() : null;
    if (!id) return null;
    const ref = db.doc('data/users/' + id + '/team');
    const unsure = snap => snap && !snap.exists && snap.metadata && snap.metadata.fromCache;
    return {
      name: 'your Claude account',
      async read() {
        let snap = await ref.get();
        if (unsure(snap)) { await new Promise(r => setTimeout(r, 2000)); snap = await ref.get(); }
        if (unsure(snap)) throw new Error('could not check');
        return snap && snap.exists ? snap.data().json : null;
      },
      write(json, meta) { return ref.set({ v: 1, t: meta.t, gid: meta.gid, json }); },
      clear() { return Promise.resolve(ref.delete()); }
    };
  });

  root.PBStore = PBStore;
})(typeof window !== 'undefined' ? window : globalThis);
