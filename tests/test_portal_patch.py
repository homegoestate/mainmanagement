import hashlib
import importlib.util
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('patch',ROOT/'tools/integrate_portal.py')
p=importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)

class PortalTests(unittest.TestCase):
 def setUp(self):
  self.s=(ROOT/'index.html').read_text(encoding='utf-8')
 def test_original_firebase_configuration_and_role_metadata_unchanged(self):
  # Re-baselined 2026-11-17 (Claude) after reviewing the 2026-11-12 Firebase Authentication change:
  # same mainmanagement project config, plus getAuth, a localhost-only emulator switch, authReady and currentAccess;
  # role metadata, default employees and alias map unchanged.
  frag=self.s[self.s.index('const firebaseConfig = {'):self.s.index('const DASHBOARD_ITEMS = [')]
  # Re-baselined 2026-12-17 (Claude, 楊總指示): departed 呂蕙蓁 removed from default employees and alias map;
  # CASE_ROLES/canOpenItem added for role-based menus. Firebase config and role metadata unchanged.
  # Preserve the original digest and separately pin the reviewed owner bindings and allocation gate.
  # Re-baselined 2026-12-24 (Claude) after comparing 0169add7 with caae5c7a line by line. The only differences:
  # role CHAIR (CASE_READ only) and CHAIR in CASE_ROLES and in the allocation gate, as 楊總 asked;
  # clearing the CEO binding also closes the land tool and the lesson window. Nothing else changed.
  # 2026-12-26 07:30 UTC+8, a357ba58c4 -> 84794cd5c1 (2.3), also verified in 239f778c62.
  # Both original digests match after reversing only the per-user tools, cleanup and menu changes.
  # Keep pinning BOTH full fragments, including the new grant code. Config and roles are unchanged.
  start, stop = frag.index('// The private studio'), frag.index('const ERP_SESSION_KEY')
  guard, end = frag.index('  if(item.module==="fenping")'), frag.index('  if (!item.roles)')
  self.assertTrue(start < stop < guard < end)
  access = frag[start:stop] + frag[guard:end]
  self.assertEqual(hashlib.sha256(access.encode()).hexdigest(),'c78c34b73dc18abc921bd80e2ad42749911b9c65fa5147f0a79f35f354efbe88')
  original = frag[:start] + '\n' + frag[stop:guard] + frag[end:]
  self.assertEqual(hashlib.sha256(original.encode()).hexdigest(),'339d568776c603ade97fd38e1ab4890c91bb3e24b23d6b504cd656a130859cb0')
  self.assertIn('projectId: "mainmanagement-1f3d2"',frag)
  self.assertIn('["localhost", "127.0.0.1"].includes(location.hostname)',frag)
 def test_existing_brand_styling_exact(self):
  frag=self.s[self.s.index('<style>'):self.s.index('</style>')+len('</style>')]
  self.assertEqual(hashlib.sha256(frag.encode()).hexdigest(),'18b674d7387b14a8acec8921eae227eb2ce38d9ad9b4d55dbec1c7292f934d72')
 def test_do_not_seed_or_resurrect_employees(self):
  self.assertNotIn('await seedDefaultEmployees();',self.s)
  frag=self.s[self.s.index('async function getEmployee(name)'):self.s.index('async function resolveLoginIdentity(',self.s.index('async function getEmployee(name)'))]
  self.assertNotIn('await set(',frag)
  self.assertIn('Never recreate a missing or archived staff row',frag)
 def test_preserve_employee_and_user_unmodeled_fields(self):
  # Since 2026-11-12 passwords live only in Firebase Authentication; saving staff never writes one.
  frag=self.s[self.s.index('async function saveEmployee()'):self.s.index('window.editEmployee',self.s.index('async function saveEmployee()'))]
  self.assertIn('await update(ref(db, "employees/" + safeKey(name)), rec)',frag)
  self.assertNotIn('password',frag)
  self.assertNotIn('await set(',frag)
 def test_no_hard_delete_in_former_employee_actions(self):
  start=self.s.index('window.deactivateEmployee =')
  frag=self.s[start:self.s.index('// ---- Account administration',start)]
  self.assertNotIn('await remove(',frag)
  self.assertIn('setActiveEmployee(name, false)',frag)
  self.assertIn('封存說明',self.s)
 def test_login_requires_firebase_auth_access_and_signs_out_on_failure(self):
  # Replaces the retired legacy-audit test (2026-11-17, Claude): the gate is now Firebase Auth + access/<uid>.
  frag=self.s[self.s.index('async function login()'):self.s.index('function enterDashboard(')]
  self.assertIn('await signInWithEmailAndPassword(auth, email, pass)',frag)
  self.assertIn('await signOut(auth).catch(() => {});',frag)
  self.assertIn('login-feedback',frag)
  access=self.s[self.s.index('async function loadAccess(user)'):self.s.index('async function completeSignedInSession(')]
  self.assertIn('access.active !== true',access)
  complete=self.s[self.s.index('async function completeSignedInSession('):self.s.index('function friendlyAuthError(')]
  self.assertIn('currentAccess = await loadAccess(user);',complete)
  self.assertNotIn('password',complete)
 def test_cancel_stale_module_callbacks(self):
  self.assertIn('portalNavigationSequence',self.s)
  self.assertIn('navigationSequence !== portalNavigationSequence',self.s)
  self.assertIn('event.source !== $("content-frame").contentWindow',self.s)
  self.assertIn('event.origin !== new URL(currentFrameItem.url, location.href).origin',self.s)
  self.assertNotIn('postMessage(payload, "*")',self.s)
 def test_news_and_existing_modules_still_present(self):
  self.assertIn('// HG_PUBLIC_NEWS_BRIDGE_20261020',self.s)
  self.assertIn('./portal-news.mjs?v=20261020.1',self.s)
  self.assertNotIn('api.allorigins.win',self.s)
  self.assertNotIn('rss2json.com',self.s)
  # 2026-12-08 Claude: 10 -> 11 after the osha-tainan (台南職安地圖) module was added at 楊總's request.
  self.assertEqual(self.s[self.s.index('const DASHBOARD_ITEMS = ['):self.s.index('let currentSession =')].count('module: '),12)  # 2026-12-17: + loanEval
 def test_unknown_baseline_refused(self):
  with self.assertRaises(ValueError):
   p.patch_bytes(b'<html>unexpected</html>')
 def test_idempotent_news_patch(self):
  raw=(ROOT/'index.html').read_bytes()
  self.assertEqual(p.patch_bytes(raw),raw)

if __name__=='__main__':
 unittest.main()
