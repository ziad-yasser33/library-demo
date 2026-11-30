/**
 * auth.js - نظام المصادقة وفتح وإدارة الوردية (UC-01)
 * تصميم واقعي احترافي (Human Software Design)
 */

(function () {
    window.App = window.App || {};

    const Auth = {
        init: function () {
            this.bindEvents();
            this.renderAuthState();
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                this.renderAuthState();
            });
        },

        quickLogin: function (userId) {
            const user = window.App.Store.loginUser(userId);
            if (user) {
                window.App.showToast(`تم تسجيل الدخول: ${user.name}`, 'success');
                if (user.role === 'employee' && !window.App.Store.get('currentShift')) {
                    this.showOpenShiftModal();
                } else {
                    window.App.router.navigate(user.role === 'admin' ? 'admin' : 'pos');
                }
            }
        },

        handleManualLogin: function (e) {
            e.preventDefault();
            const username = document.getElementById('loginUsername').value.trim();
            const pin = document.getElementById('loginPin').value.trim();

            const users = window.App.Store.get('users') || [];
            const user = users.find(u => u.username === username && u.pin === pin);

            if (user) {
                this.quickLogin(user.id);
            } else {
                window.App.showToast('بيانات الدخول غير صحيحة، تأكد من اسم المستخدم ورقم PIN', 'error');
            }
        },

        logout: function () {
            window.App.Store.logoutUser();
            window.App.showToast('تم تسجيل الخروج', 'info');
            window.App.router.navigate('auth');
        },

        showOpenShiftModal: function () {
            const modal = document.getElementById('openShiftModal');
            if (modal) {
                const hour = new Date().getHours();
                const isMorning = hour >= 6 && hour < 16;
                const morningRadio = document.getElementById('shiftMorning');
                const eveningRadio = document.getElementById('shiftEvening');
                if (morningRadio && eveningRadio) {
                    morningRadio.checked = isMorning;
                    eveningRadio.checked = !isMorning;
                }
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeOpenShiftModal: function () {
            const modal = document.getElementById('openShiftModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        confirmOpenShift: function (e) {
            e.preventDefault();
            const shiftType = document.querySelector('input[name="shiftType"]:checked')?.value || 'صباحي';
            const floatInput = document.getElementById('shiftStartFloat');
            const startFloat = parseFloat(floatInput.value) || 0;

            if (startFloat < 0) {
                window.App.showToast('قيمة عهدة البداية غير صحيحة', 'error');
                return;
            }

            try {
                const shift = window.App.Store.openShift(shiftType, startFloat);
                this.closeOpenShiftModal();
                window.App.showToast(`تم فتح وردية ${shiftType} (#${shift.id}) بعهدة ${startFloat} ج.م`, 'success');
                window.App.router.navigate('pos');
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        renderAuthState: function () {
            const currentUser = window.App.Store.get('currentUser');
            const currentShift = window.App.Store.get('currentShift');

            const userProfileArea = document.getElementById('headerUserProfile');
            const shiftBadgeArea = document.getElementById('headerShiftBadge');
            const demoSwitcherActive = document.getElementById('demoCurrentStatus');
            const mainSidebar = document.getElementById('mainSidebar');
            const mainAppHeader = document.getElementById('mainAppHeader');

            // إخفاء السايدبار والهيدر طالما المستخدم غير مسجل دخول أو في شاشة العميل أو شاشة الدخول
            const shouldShowNav = currentUser && window.App.router?.currentView !== 'client' && window.App.router?.currentView !== 'auth';
            if (shouldShowNav) {
                if (mainSidebar) mainSidebar.classList.remove('hidden');
                if (mainAppHeader) mainAppHeader.classList.remove('hidden');
            } else {
                if (mainSidebar) mainSidebar.classList.add('hidden');
                if (mainAppHeader) mainAppHeader.classList.add('hidden');
            }

            // 1. بروفايل الهيدر
            if (userProfileArea) {
                if (currentUser) {
                    const roleLabel = currentUser.role === 'admin' ? 'صاحب المكتبة' : 'موظف وردية';

                    userProfileArea.innerHTML = `
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center font-bold text-xs">
                                ${currentUser.name.charAt(0)}
                            </div>
                            <div class="text-right leading-tight">
                                <div class="flex items-center gap-1.5">
                                    <span class="font-bold text-slate-900 text-xs">${currentUser.name}</span>
                                    <span class="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded border border-slate-200">${roleLabel}</span>
                                </div>
                                <span class="text-[11px] text-slate-400 font-mono">@${currentUser.username}</span>
                            </div>
                            <button onclick="window.App.Auth.logout()" title="تسجيل الخروج" class="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition text-xs mr-1">
                                <i class="fa-solid fa-arrow-right-from-bracket"></i>
                            </button>
                        </div>
                    `;
                } else {
                    userProfileArea.innerHTML = '';
                }
            }

            // 2. شارة الوردية في الهيدر - واضحة وهادئة
            if (shiftBadgeArea) {
                if (currentShift && currentShift.status === 'open') {
                    shiftBadgeArea.innerHTML = `
                        <div class="flex items-center gap-2 bg-white border border-slate-200 px-2.5 py-1 rounded-md text-xs">
                            <span class="w-2 h-2 rounded-full bg-emerald-600"></span>
                            <div class="text-[11px] leading-tight">
                                <span class="font-bold text-slate-800">وردية ${currentShift.shiftType}</span>
                                <span class="text-slate-400 font-mono text-[10px] ml-1">#${currentShift.id}</span>
                            </div>
                            <button onclick="window.App.router.navigate('shift')" class="text-[11px] text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded transition font-medium mr-1 border border-slate-200">
                                الدرج
                            </button>
                        </div>
                    `;
                } else {
                    shiftBadgeArea.innerHTML = `
                        <div class="flex items-center gap-2 bg-white border border-slate-200 px-2.5 py-1 rounded-md text-xs text-slate-600">
                            <span class="w-2 h-2 rounded-full bg-slate-400"></span>
                            <span class="text-[11px]">الوردية مغلقة</span>
                            ${currentUser ? `
                                <button onclick="window.App.Auth.showOpenShiftModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-medium px-2 py-0.5 rounded text-[11px] mr-1">
                                    فتح وردية
                                </button>
                            ` : ''}
                        </div>
                    `;
                }
            }

            // 3. ملخص شريط الديمو
            if (demoSwitcherActive) {
                const userLabel = currentUser ? `${currentUser.name} (${currentUser.role === 'admin' ? 'أدمن' : 'موظف'})` : 'غير مسجل';
                const shiftLabel = currentShift ? `وردية ${currentShift.shiftType} (#${currentShift.id})` : 'مغلقة';
                demoSwitcherActive.textContent = `المستخدم: ${userLabel} • الوردية: ${shiftLabel}`;
            }

            this.renderAuthView();
        },

        renderAuthView: function () {
            const container = document.getElementById('view-auth');
            if (!container) return;

            const currentUser = window.App.Store.get('currentUser');
            const currentShift = window.App.Store.get('currentShift');

            if (currentUser) {
                container.innerHTML = `
                    <div class="max-w-xl mx-auto my-6 bg-white rounded-xl border border-slate-200 p-6 text-center">
                        <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-800 border border-slate-200 mx-auto flex items-center justify-center text-base mb-3">
                            <i class="fa-solid fa-check"></i>
                        </div>
                        <h2 class="text-base font-bold text-slate-900 mb-0.5">مرحباً بك، ${currentUser.name}</h2>
                        <p class="text-slate-500 text-xs mb-5">أنت مسجل الدخول بصلاحية <span class="font-semibold text-slate-700">${currentUser.role === 'admin' ? 'مدير النظام (صاحب المكتبة)' : 'موظف وردية'}</span></p>

                        <!-- تفاصيل الوردية -->
                        <div class="bg-slate-50 border border-slate-200 rounded-lg p-4 text-right mb-5">
                            <div class="flex items-center justify-between mb-3 pb-2 border-b border-slate-200/80">
                                <span class="text-xs font-semibold text-slate-600">حالة الوردية الحالية:</span>
                                ${currentShift ? `
                                    <span class="bg-emerald-50 text-emerald-800 text-[11px] px-2 py-0.5 rounded font-medium border border-emerald-200">مفتوحة بنجاح</span>
                                ` : `
                                    <span class="bg-slate-200/70 text-slate-700 text-[11px] px-2 py-0.5 rounded font-medium">الوردية مغلقة</span>
                                `}
                            </div>
                            ${currentShift ? `
                                <div class="grid grid-cols-3 gap-2.5 text-xs">
                                    <div class="bg-white p-2.5 rounded border border-slate-200">
                                        <div class="text-[11px] text-slate-500">رقم الوردية</div>
                                        <div class="font-bold font-mono text-slate-900 mt-0.5">#${currentShift.id}</div>
                                    </div>
                                    <div class="bg-white p-2.5 rounded border border-slate-200">
                                        <div class="text-[11px] text-slate-500">النوع</div>
                                        <div class="font-bold text-slate-900 mt-0.5">${currentShift.shiftType}</div>
                                    </div>
                                    <div class="bg-white p-2.5 rounded border border-slate-200">
                                        <div class="text-[11px] text-slate-500">عهدة الفكة</div>
                                        <div class="font-bold text-slate-900 font-mono mt-0.5">${currentShift.startFloat} ج.م</div>
                                    </div>
                                </div>
                            ` : `
                                <p class="text-xs text-slate-600 mb-3">لا توجد وردية مفتوحة على هذا الدرج. افتح وردية لبدء عمليات البيع السريع وتلقي التقديمات.</p>
                                <button onclick="window.App.Auth.showOpenShiftModal()" class="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3 rounded-lg text-xs transition flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-key text-[11px]"></i> فتح وردية جديدة الآن
                                </button>
                            `}
                        </div>

                        <!-- أزرار التوجيه السريع -->
                        <div class="grid grid-cols-2 gap-2.5 mb-4">
                            <button onclick="window.App.router.navigate('pos')" class="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-3 rounded-lg text-xs transition">
                                <i class="fa-solid fa-cash-register text-xs"></i> شاشة الكاشير (POS)
                            </button>
                            ${currentUser.role === 'admin' ? `
                                <button onclick="window.App.router.navigate('admin')" class="flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold py-2.5 px-3 rounded-lg text-xs transition">
                                    <i class="fa-solid fa-chart-simple text-xs"></i> لوحة صاحب المكتبة
                                </button>
                            ` : `
                                <button onclick="window.App.router.navigate('applications')" class="flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold py-2.5 px-3 rounded-lg text-xs transition">
                                    <i class="fa-solid fa-folder-open text-xs"></i> شاشة التقديمات
                                </button>
                            `}
                        </div>

                        <div class="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                            <button onclick="window.App.Auth.logout()" class="text-red-600 hover:text-red-700 font-medium">
                                تسجيل الخروج والتبديل
                            </button>
                            <span class="text-slate-400 text-[11px]">نظام إدارة المكتبة</span>
                        </div>
                    </div>
                `;
                return;
            }

            // شاشة الدخول المنظمة - بدون ألوان فاقعة أو تدرجات صناعية
            container.innerHTML = `
                <div class="max-w-3xl mx-auto my-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    
                    <!-- عمود اختيار المشغل السريع (Quick Switcher) -->
                    <div class="md:col-span-5 bg-white rounded-xl p-5 border border-slate-200">
                        <div class="mb-4 pb-2 border-b border-slate-100">
                            <h3 class="text-xs font-bold text-slate-900 uppercase tracking-wider">مشغلو النظام التجريبي</h3>
                            <p class="text-[11px] text-slate-500 mt-0.5">اختر حساباً للدخول الفوري وتجربة الصلاحيات:</p>
                        </div>

                        <div class="space-y-2">
                            <button onclick="window.App.Auth.quickLogin('u1')" class="w-full text-right p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-between transition group">
                                <div class="flex items-center gap-2.5">
                                    <div class="w-7 h-7 rounded bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold">
                                        أ
                                    </div>
                                    <div>
                                        <div class="font-semibold text-xs text-slate-900">أ. أحمد (صاحب المكتبة)</div>
                                        <div class="text-[11px] text-slate-500">لوحة الإدارة، المخزن، والأرباح</div>
                                    </div>
                                </div>
                                <i class="fa-solid fa-chevron-left text-slate-400 group-hover:text-slate-700 text-xs transition"></i>
                            </button>

                            <button onclick="window.App.Auth.quickLogin('u2')" class="w-full text-right p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-between transition group">
                                <div class="flex items-center gap-2.5">
                                    <div class="w-7 h-7 rounded bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold">
                                        ز
                                    </div>
                                    <div>
                                        <div class="font-semibold text-xs text-slate-900">زياد فتحي (موظف صباحي)</div>
                                        <div class="text-[11px] text-slate-500">كاشير POS وتقديمات - وردية 1</div>
                                    </div>
                                </div>
                                <i class="fa-solid fa-chevron-left text-slate-400 group-hover:text-slate-700 text-xs transition"></i>
                            </button>

                            <button onclick="window.App.Auth.quickLogin('u3')" class="w-full text-right p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-between transition group">
                                <div class="flex items-center gap-2.5">
                                    <div class="w-7 h-7 rounded bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold">
                                        م
                                    </div>
                                    <div>
                                        <div class="font-semibold text-xs text-slate-900">محمد صابر (موظف مسائي)</div>
                                        <div class="text-[11px] text-slate-500">كاشير POS - وردية 2</div>
                                    </div>
                                </div>
                                <i class="fa-solid fa-chevron-left text-slate-400 group-hover:text-slate-700 text-xs transition"></i>
                            </button>
                        </div>

                        <div class="mt-4 pt-3 border-t border-slate-100">
                            <button onclick="window.App.router.navigate('client')" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2 px-3 rounded-lg transition flex items-center justify-center gap-2 border border-slate-200">
                                <i class="fa-solid fa-mobile-screen text-slate-500 text-xs"></i>
                                <span>تجربة بوابة العميل (الرقم القومي)</span>
                            </button>
                        </div>
                    </div>

                    <!-- عمود تسجيل الدخول اليدوي -->
                    <div class="md:col-span-7 bg-white rounded-xl p-6 border border-slate-200">
                        <div class="mb-5 pb-3 border-b border-slate-100">
                            <h2 class="text-sm font-bold text-slate-900">تسجيل الدخول</h2>
                            <p class="text-xs text-slate-500 mt-0.5">أدخل اسم المستخدم والرقم السري الخاص بحسابك</p>
                        </div>

                        <form onsubmit="window.App.Auth.handleManualLogin(event)" class="space-y-3.5">
                            <div>
                                <label class="block text-xs font-semibold text-slate-700 mb-1">اسم المستخدم</label>
                                <input type="text" id="loginUsername" placeholder="مثال: admin أو zeyad" required
                                    class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-800 focus:ring-1 focus:ring-slate-800 transition">
                                <span class="text-[11px] text-slate-400 mt-1 block">الحسابات: admin, zeyad, mohamed</span>
                            </div>

                            <div>
                                <label class="block text-xs font-semibold text-slate-700 mb-1">الرقم السري (PIN)</label>
                                <input type="password" id="loginPin" placeholder="1234" required
                                    class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 font-mono tracking-wider focus:outline-none focus:border-slate-800 focus:ring-1 focus:ring-slate-800 transition">
                                <span class="text-[11px] text-slate-400 mt-1 block">الرقم السري التجريبي للجميع: 1234</span>
                            </div>

                            <button type="submit" class="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-lg text-xs transition mt-2">
                                تسجيل الدخول
                            </button>
                        </form>

                        <div class="mt-5 p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                            <span class="font-bold text-slate-800">ملاحظة (حالة UC-01):</span>
                            عند تسجيل دخول الموظف، يطلب النظام إدخال عهدة الفكة بالدرج وتحديد نوع الوردية لاعتمادها كنقطة بداية لحسابات الإغلاق.
                        </div>
                    </div>

                </div>
            `;
        }
    };

    window.App.Auth = Auth;
})();
