/**
 * client.js - بوابة العميل المتجاوبة للموبايل (Client Web Portal)
 * المرحلة 6 - تغطية المتطلبات: FR-5.1, FR-5.2, FR-5.3 وحالات الاستخدام UC-03, UC-08
 * ستايل برودكت نظيف ومريح للعين (Human Product Design - Mobile First)
 */

(function () {
    window.App = window.App || {};

    const Client = {
        session: null, // { nationalId, phone, client, isNew }
        activeTab: 'my_apps', // 'my_apps', 'new_app', 'new_cv', 'contact'
        selectedCompId: null,

        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                if (window.App.router && window.App.router.currentView === 'client') {
                    this.render();
                }
            });
        },

        // تسجيل الدخول السريع للعملاء التجريبيين (للاختبار السريع)
        quickDemoLogin: function (nationalId, phone) {
            const res = window.App.Store.clientAuth(nationalId, phone);
            if (res.success) {
                this.session = res;
                window.App.showToast(`مرحباً بك في بوابة العميل`, 'success');
                this.render();
            } else {
                window.App.showToast(res.error, 'error');
            }
        },

        // تسجيل الدخول اليدوي
        handleLogin: function (e) {
            e.preventDefault();
            const nationalId = document.getElementById('clientLoginNatId').value.trim();
            const phone = document.getElementById('clientLoginPhone').value.trim();

            const res = window.App.Store.clientAuth(nationalId, phone);
            if (res.success) {
                this.session = res;
                if (res.isNew) {
                    window.App.showToast('أهلاً بك عميلاً جديداً! يمكنك الآن التقديم ورفع أوراقك فوراً', 'info');
                    this.activeTab = 'new_app';
                } else {
                    window.App.showToast(`مرحباً بك، ${res.client?.name || ''}`, 'success');
                    this.activeTab = 'my_apps';
                }
                this.render();
            } else {
                window.App.showToast(res.error, 'error');
            }
        },

        logout: function () {
            this.session = null;
            this.activeTab = 'my_apps';
            window.App.showToast('تم تسجيل الخروج من بوابة العميل', 'info');
            this.render();
        },

        setTab: function (tab) {
            this.activeTab = tab;
            this.render();
        },

        // تقديم طلب مسابقة جديد من البوابة (FR-5.2)
        handleSubmitApplication: function (e) {
            e.preventDefault();
            const compId = document.getElementById('portalCompSelect').value;
            const clientName = document.getElementById('portalClientName').value.trim();
            const paymentType = document.querySelector('input[name="portalPaymentType"]:checked')?.value || 'تحويل إلكتروني';
            const govEmail = document.getElementById('portalGovEmail').value.trim();
            const govPassword = document.getElementById('portalGovPassword').value.trim();

            if (!clientName) {
                window.App.showToast('الاسم ثلاثي أو رباعي مطلوب', 'error');
                return;
            }

            const comps = window.App.Store.get('competitions') || [];
            const comp = comps.find(c => c.id === compId);
            if (!comp) return;

            const stage1 = comp.stages[0] || { id: 1, name: 'المرحلة الأولى', price: 100 };
            const isOnlineTransfer = paymentType === 'تحويل إلكتروني';

            try {
                const app = window.App.Store.createApplication({
                    competitionId: comp.id,
                    competitionTitle: comp.title,
                    clientName: clientName,
                    phone: this.session.phone,
                    nationalId: this.session.nationalId,
                    stageId: stage1.id,
                    stageName: stage1.name,
                    stagePrice: stage1.price,
                    paidAmount: isOnlineTransfer ? stage1.price : 0,
                    paymentMethod: isOnlineTransfer ? 'فودافون كاش' : 'كاش',
                    status: isOnlineTransfer ? 'قيد مراجعة الدفع' : 'بانتظار الحضور للدفع بالمكتبة',
                    govEmail: govEmail,
                    govPassword: govPassword,
                    lastMessage: isOnlineTransfer 
                        ? 'تم استلام أوراقك وسكرين شوت التحويل بنجاح، وجاري مراجعة الموظف للبدء في التسجيل.'
                        : 'تم تسجيل طلبك مبدئياً. يرجى التوجه لمقر المكتبة لسداد الرسوم والبدء.',
                    attachments: (function () {
                        const atts = [];
                        const fileInput = document.getElementById('portalAppFile');
                        const receiptInput = document.getElementById('portalAppReceipt');
                        if (fileInput && fileInput.files && fileInput.files[0]) {
                            atts.push({
                                name: fileInput.files[0].name,
                                url: URL.createObjectURL(fileInput.files[0]),
                                uploadedAt: new Date().toLocaleDateString('ar-EG')
                            });
                        } else {
                            atts.push({
                                name: 'صورة_البطاقة_الشخصية.jpg',
                                url: 'https://placehold.co/400x250/png?text=National+ID',
                                uploadedAt: new Date().toLocaleDateString('ar-EG')
                            });
                        }
                        if (receiptInput && receiptInput.files && receiptInput.files[0]) {
                            atts.push({
                                name: receiptInput.files[0].name,
                                url: URL.createObjectURL(receiptInput.files[0]),
                                uploadedAt: new Date().toLocaleDateString('ar-EG')
                            });
                        } else if (isOnlineTransfer) {
                            atts.push({
                                name: 'إيصال_التحويل_الإلكتروني.jpg',
                                url: 'https://placehold.co/300x500/png?text=Payment+Receipt',
                                uploadedAt: new Date().toLocaleDateString('ar-EG')
                            });
                        }
                        return atts;
                    })()
                });

                // تحديث ملف العميل في الجلسة إذا كان جديداً
                const updatedClient = (window.App.Store.get('clients') || []).find(c => c.nationalId === this.session.nationalId);
                if (updatedClient) {
                    this.session.client = updatedClient;
                    this.session.isNew = false;
                }

                window.App.showToast(`تم إرسال طلب التقديم #${app.id} بنجاح!`, 'success');
                this.activeTab = 'my_apps';
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // طلب سيرة ذاتية (CV) من البوابة (FR-3.1)
        handleSubmitCvOrder: function (e) {
            e.preventDefault();
            const clientName = document.getElementById('portalCvName').value.trim();
            const lang = document.getElementById('portalCvLang').value;
            const title = document.getElementById('portalCvTitle').value.trim();
            const education = document.getElementById('portalCvEducation').value.trim();
            const experience = document.getElementById('portalCvExperience').value.trim();
            const skills = document.getElementById('portalCvSkills').value.trim();
            const settings = window.App.Store.get('settings') || {};

            const cvPrice = settings.cvPrice || 80;
            const deposit = cvPrice * ((settings.cvDepositPercent || 50) / 100);

            const photoInput = document.getElementById('portalCvPhoto');
            let avatarUrl = '';
            if (photoInput && photoInput.files && photoInput.files[0]) {
                avatarUrl = URL.createObjectURL(photoInput.files[0]);
            }

            try {
                const cvOrder = window.App.Store.createCvOrder({
                    clientName: clientName,
                    phone: this.session.phone,
                    lang: lang,
                    totalPrice: cvPrice,
                    depositPaid: deposit,
                    paymentMethod: 'فودافون كاش',
                    status: 'قيد المراجعة',
                    avatarUrl: avatarUrl || undefined,
                    data: {
                        title: title || 'لم يحدد',
                        education: education || 'لم يحدد',
                        experience: experience || 'لا توجد خبرات سابقة',
                        skills: skills || 'مهارات عامة',
                        courses: 'لم تسجل كورسات'
                    }
                });

                window.App.showToast(`تم إرسال بيانات الـ CV #${cvOrder.id} بنجاح! جاري المراجعة والتنفيذ.`, 'success');
                this.activeTab = 'my_apps';
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // معاينة الملفات الحقيقية المرفوعة (صور أو PDF)
        handleFilePreview: function (input, previewId) {
            const previewEl = document.getElementById(previewId);
            if (!previewEl) return;
            if (input.files && input.files[0]) {
                const file = input.files[0];
                const isImage = file.type.startsWith('image/');
                const sizeKb = (file.size / 1024).toFixed(0);

                if (isImage) {
                    const reader = new FileReader();
                    reader.onload = function (e) {
                        previewEl.innerHTML = `
                            <div class="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2.5 mt-2 animate-fade-in text-right">
                                <img src="${e.target.result}" class="w-10 h-10 object-cover rounded border border-slate-200 shrink-0">
                                <div class="truncate leading-tight flex-1">
                                    <span class="font-bold text-[11px] text-slate-800 block truncate">${file.name}</span>
                                    <span class="text-[10px] text-emerald-700 font-mono"><i class="fa-solid fa-check text-[10px] ml-1"></i>جاهز للمعاينة (${sizeKb} KB)</span>
                                </div>
                            </div>
                        `;
                    };
                    reader.readAsDataURL(file);
                } else {
                    previewEl.innerHTML = `
                        <div class="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2.5 mt-2 animate-fade-in text-right">
                            <i class="fa-solid fa-file-pdf text-red-600 text-2xl shrink-0"></i>
                            <div class="truncate leading-tight flex-1">
                                <span class="font-bold text-[11px] text-slate-800 block truncate">${file.name}</span>
                                <span class="text-[10px] text-emerald-700 font-mono"><i class="fa-solid fa-check text-[10px] ml-1"></i>مستند PDF جاهز (${sizeKb} KB)</span>
                            </div>
                        </div>
                    `;
                }
            }
        },

        // فتح نافذة رفع أوراق المرحلة التالية (Modal بديل prompt)
        showNextStageModal: function (appId, nextStageId, nextStageName, nextStagePrice) {
            const modal = document.getElementById('clientNextStageModal');
            if (modal) {
                document.getElementById('clientNextAppId').value = appId;
                document.getElementById('clientNextStageId').value = nextStageId;
                document.getElementById('clientNextStageTitle').textContent = nextStageName;
                document.getElementById('clientNextStageFee').textContent = nextStagePrice + ' ج.م';
                document.getElementById('clientNextFilePreview').innerHTML = '';
                document.getElementById('clientNextReceiptPreview').innerHTML = '';
                document.getElementById('clientNextStageFile').value = '';
                document.getElementById('clientNextStageReceipt').value = '';
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeNextStageModal: function () {
            const modal = document.getElementById('clientNextStageModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        saveNextStageUpload: function (e) {
            e.preventDefault();
            const appId = document.getElementById('clientNextAppId').value;
            const stageId = parseInt(document.getElementById('clientNextStageId').value) || 2;
            const method = document.getElementById('clientNextMethod').value;
            const fileInput = document.getElementById('clientNextStageFile');
            const receiptInput = document.getElementById('clientNextStageReceipt');

            let attachments = [];
            if (fileInput && fileInput.files && fileInput.files[0]) {
                attachments.push({
                    name: fileInput.files[0].name,
                    url: URL.createObjectURL(fileInput.files[0]),
                    uploadedAt: new Date().toLocaleDateString('ar-EG')
                });
            } else {
                attachments.push({
                    name: 'أوراق_المرحلة_المرفوعة.pdf',
                    url: 'https://placehold.co/400x250/png?text=Next+Stage+Docs',
                    uploadedAt: new Date().toLocaleDateString('ar-EG')
                });
            }

            let proofUrl = 'https://placehold.co/300x500/png?text=Stage+Receipt';
            if (receiptInput && receiptInput.files && receiptInput.files[0]) {
                proofUrl = URL.createObjectURL(receiptInput.files[0]);
            }

            try {
                window.App.Store.clientSubmitNextStage(appId, stageId, method, attachments, proofUrl);
                window.App.showToast('تم رفع مستندات المرحلة التالية بنجاح، وستتم مراجعتها من قِبل المكتبة فوراً', 'success');
                this.closeNextStageModal();
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // رسم شاشة بوابة العميل
        render: function () {
            const container = document.getElementById('view-client');
            if (!container) return;

            // إذا لم يكن مسجل دخول للبوابة
            if (!this.session) {
                this.renderLoginView(container);
                return;
            }

            // إذا كان مسجل دخول، نعرض لوحة الموبايل المتكاملة
            this.renderDashboardView(container);
        },

        // 1. شاشة تسجيل الدخول السريع للعميل (FR-5.1 & UC-08)
        renderLoginView: function (container) {
            container.innerHTML = `
                <div class="max-w-md mx-auto my-6 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    
                    <!-- رأس الدخول والشعار -->
                    <div class="text-center pb-5 mb-5 border-b border-slate-100">
                        <div class="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center text-xl mx-auto mb-3">
                            <i class="fa-solid fa-mobile-screen"></i>
                        </div>
                        <h2 class="text-base font-bold text-slate-900">بوابة خدمات طلاب مكتبة المتفوقين</h2>
                        <p class="text-xs text-slate-500 mt-1">
                            متابعة نتائج التقديمات، مواعيد الاختبارات، وطلب وتصميم السيرة الذاتية (CV).
                        </p>
                    </div>

                    <!-- أزرار الدخول السريع للاختبار (Demo Fast Login) -->
                    <div class="mb-5 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                        <span class="text-[11px] font-bold text-slate-700 block">تجربة سريعة للعملاء المسجلين:</span>
                        <div class="grid grid-cols-2 gap-2">
                            <button onclick="window.App.Client.quickDemoLogin('29905151234567', '01098765432')"
                                class="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-right transition">
                                <span class="font-bold text-xs text-slate-900 block truncate">محمود عبد الرازق</span>
                                <span class="text-[10px] text-amber-800 font-mono block">عليه: 50 ج.م</span>
                            </button>

                            <button onclick="window.App.Client.quickDemoLogin('30101011409876', '01155443322')"
                                class="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-right transition">
                                <span class="font-bold text-xs text-slate-900 block truncate">إبراهيم السيد</span>
                                <span class="text-[10px] text-slate-400 font-mono block">خالص الحساب</span>
                            </button>
                        </div>
                    </div>

                    <!-- فورم الدخول بالرقم القومي والتليفون فقط (FR-5.1) -->
                    <form onsubmit="window.App.Client.handleLogin(event)" class="space-y-3.5 text-xs">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">الرقم القومي (14 رقم) *</label>
                            <input type="text" id="clientLoginNatId" placeholder="2990XXXXXXXXXX" maxlength="14" required
                                class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:border-slate-800 transition">
                            <span class="text-[10px] text-slate-400 mt-0.5 block">الرقم المطبوع على بطاقة الرقم القومي</span>
                        </div>

                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">رقم التليفون / الواتساب *</label>
                            <input type="tel" id="clientLoginPhone" placeholder="01XXXXXXXXX" required
                                class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:border-slate-800 transition">
                            <span class="text-[10px] text-slate-400 mt-0.5 block">يجب أن يطابق الرقم المسجل لفتح الملف</span>
                        </div>

                        <button type="submit" class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 rounded-lg text-xs transition shadow-xs mt-2">
                            تسجيل الدخول ومتابعة الطلبات
                        </button>
                    </form>

                    <div class="mt-5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 leading-relaxed">
                        <i class="fa-solid fa-lock text-slate-500 ml-1"></i>
                        إذا كنت عميلاً جديداً، فقط اكتب رقمك القومي وتليفونك واضغط تسجيل، وسيتم فتح حساب جديد لك فورياً لتقديم أوراقك.
                    </div>
                </div>

                <!-- صندوق ملاحظات حالات الاستخدام (UC-08) كمرجع للاختبار -->
                <div class="max-w-md mx-auto mt-6 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                    <div class="font-bold text-slate-900 mb-1 flex items-center gap-2">
                        <i class="fa-solid fa-clipboard-check text-slate-600"></i>
                        <span>مرجع اختبار حالة الاستخدام (UC-08: بوابة العميل والمتابعة):</span>
                    </div>
                    <ul class="list-disc list-inside space-y-1 text-slate-600 text-[11px] mr-2">
                        <li><strong>الدخول برقم البطاقة والتليفون فقط:</strong> لا حاجة لكلمات مرور معقدة للعميل؛ الدخول يطابق الرقمين معاً لحماية الخصوصية.</li>
                        <li><strong>متابعة رسائل الموظف الحية:</strong> يرى العميل آخر تحديث كتبه موظف المكتبة فوراً (مثل إعلان ميعاد الاختبار).</li>
                        <li><strong>التقديم وتصميم الـ CV:</strong> يمكن للعميل التقديم ورفع سكرين شوت التحويل دون زيارة المكتبة.</li>
                    </ul>
                </div>
            `;
        },

        // 2. شاشة لوحة تحكم العميل (Mobile Dashboard)
        renderDashboardView: function (container) {
            const session = this.session;
            const apps = (window.App.Store.get('applications') || []).filter(a => 
                (session.client && a.clientId === session.client.id) || 
                (a.nationalId && a.nationalId === session.nationalId) ||
                (a.phone && a.phone === session.phone)
            );

            const cvOrders = (window.App.Store.get('cvOrders') || []).filter(o => 
                o.phone === session.phone || (session.client && o.clientName === session.client.name)
            );

            const settings = window.App.Store.get('settings') || {};
            const client = session.client || { name: 'عميل جديد', phone: session.phone, nationalId: session.nationalId, totalDebt: 0 };
            const tab = this.activeTab;

            container.innerHTML = `
                <div class="max-w-md mx-auto my-4 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col min-h-[600px]">
                    
                    <!-- رأس الموبايل: ملف العميل وتسجيل الخروج -->
                    <div class="bg-slate-900 text-white p-4 flex items-center justify-between">
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-full bg-slate-800 text-slate-200 border border-slate-700 flex items-center justify-center font-bold text-xs">
                                <i class="fa-solid fa-user"></i>
                            </div>
                            <div class="leading-tight">
                                <h3 class="font-bold text-xs truncate max-w-[170px]">${client.name}</h3>
                                <span class="text-[10px] text-slate-400 font-mono">${session.phone}</span>
                            </div>
                        </div>

                        <button onclick="window.App.Client.logout()" class="p-1.5 text-slate-400 hover:text-white rounded transition text-xs" title="تسجيل الخروج">
                            <i class="fa-solid fa-arrow-right-from-bracket"></i>
                        </button>
                    </div>

                    <!-- تنبيه المديونية إن وجدت (FR-5.3) -->
                    ${client.totalDebt > 0 ? `
                        <div class="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex items-center justify-between">
                            <span class="flex items-center gap-1.5 font-semibold">
                                <i class="fa-solid fa-triangle-exclamation text-amber-700 text-xs"></i>
                                <span>متبقي عليك للمكتبة:</span>
                            </span>
                            <span class="font-mono font-bold text-sm text-amber-950">${client.totalDebt} ج.م</span>
                        </div>
                    ` : ''}

                    <!-- أزرار التبويبات العلوية بالموبايل -->
                    <div class="flex items-center justify-around bg-slate-50 border-b border-slate-200 text-xs font-semibold p-1">
                        <button onclick="window.App.Client.setTab('my_apps')" class="flex-1 py-2 text-center rounded-lg transition ${tab === 'my_apps' ? 'bg-[#1E40AF] text-white shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-900'}">
                            طلباتي (${apps.length + cvOrders.length})
                        </button>
                        <button onclick="window.App.Client.setTab('new_app')" class="flex-1 py-2 text-center rounded-lg transition ${tab === 'new_app' ? 'bg-[#1E40AF] text-white shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-900'}">
                            + تقديم مسابقة
                        </button>
                        <button onclick="window.App.Client.setTab('new_cv')" class="flex-1 py-2 text-center rounded-lg transition ${tab === 'new_cv' ? 'bg-[#1E40AF] text-white shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-900'}">
                            + طلب CV
                        </button>
                        <button onclick="window.App.Client.setTab('contact')" class="flex-1 py-2 text-center rounded-lg transition ${tab === 'contact' ? 'bg-[#1E40AF] text-white shadow-2xs font-bold' : 'text-slate-500 hover:text-slate-900'}">
                            تواصل
                        </button>
                    </div>

                    <!-- محتوى التبويب المختار -->
                    <div class="p-4 flex-1 overflow-y-auto space-y-4">
                        ${tab === 'my_apps' ? this.renderMyAppsTab(apps, cvOrders) : ''}
                        ${tab === 'new_app' ? this.renderNewAppTab() : ''}
                        ${tab === 'new_cv' ? this.renderNewCvTab(settings) : ''}
                        ${tab === 'contact' ? this.renderContactTab(settings) : ''}
                    </div>

                </div>

                <!-- Modal رفع أوراق المرحلة التالية (FR-5.3 & UC-08) -->
                <div id="clientNextStageModal" class="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 hidden items-center justify-center p-4">
                    <div class="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl border border-slate-200 animate-scale-in text-right">
                        <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div>
                                <h3 class="font-bold text-sm text-slate-900">رفع أوراق المرحلة التالية</h3>
                                <span class="text-xs text-slate-500 font-medium" id="clientNextStageTitle">المرحلة الثانية</span>
                            </div>
                            <button onclick="window.App.Client.closeNextStageModal()" class="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition">
                                <i class="fa-solid fa-xmark text-xs"></i>
                            </button>
                        </div>

                        <form onsubmit="window.App.Client.saveNextStageUpload(event)" class="mt-4 space-y-3 text-xs">
                            <input type="hidden" id="clientNextAppId">
                            <input type="hidden" id="clientNextStageId">

                            <div class="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-blue-900 flex items-center justify-between">
                                <span class="font-medium">رسوم سداد هذه المرحلة:</span>
                                <span id="clientNextStageFee" class="font-bold font-mono text-sm">0 ج.م</span>
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">المستندات المطلوبة (PDF أو صورة) *</label>
                                <input type="file" id="clientNextStageFile" accept="image/*,.pdf" onchange="window.App.Client.handleFilePreview(this, 'clientNextFilePreview')"
                                    class="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer">
                                <div id="clientNextFilePreview"></div>
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">طريقة السداد *</label>
                                <select id="clientNextMethod" class="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-slate-800">
                                    <option value="فودافون كاش">تحويل فودافون كاش</option>
                                    <option value="إنستا باي">تحويل إنستا باي</option>
                                    <option value="كاش">سداد كاش لاحقاً بالمكتبة</option>
                                </select>
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">سكرين شوت / إيصال التحويل (إن وجد)</label>
                                <input type="file" id="clientNextStageReceipt" accept="image/*,.pdf" onchange="window.App.Client.handleFilePreview(this, 'clientNextReceiptPreview')"
                                    class="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer">
                                <div id="clientNextReceiptPreview"></div>
                            </div>

                            <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 rounded-lg text-xs transition">
                                    إرسال وتأكيد الرفع
                                </button>
                                <button type="button" onclick="window.App.Client.closeNextStageModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition">
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <!-- صندوق ملاحظات حالات الاستخدام (UC-08) كمرجع للاختبار -->
                <div class="max-w-md mx-auto mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                    <div class="font-bold text-slate-900 mb-1 flex items-center gap-2">
                        <i class="fa-solid fa-clipboard-check text-slate-600"></i>
                        <span>مرجع اختبار حالة الاستخدام (UC-08: بوابة العميل والمتابعة):</span>
                    </div>
                    <ul class="list-disc list-inside space-y-1 text-slate-600 text-[11px] mr-2">
                        <li><strong>متابعة رسائل الموظف:</strong> تظهر آخر رسالة تم إرسالها من شاشة التقديمات بوضوح في كارت الطلب.</li>
                        <li><strong>رفع أوراق المرحلة التالية:</strong> إذا قام الموظف بتفعيل مرحلة جديدة، يظهر للعميل زر فوري لرفع الأوراق وسكرين التحويل.</li>
                        <li><strong>التقديم أونلاين:</strong> ادخل على تبويب "+ تقديم مسابقة" وجرب التقديم بنفسك، وسينزل الطلب فوراً في شاشة الموظفين.</li>
                    </ul>
                </div>
            `;
        },

        // 1. تبويب طلباتي (المسابقات وطلبات الـ CV)
        renderMyAppsTab: function (apps, cvOrders) {
            if (apps.length === 0 && cvOrders.length === 0) {
                return `
                    <div class="text-center py-12 text-slate-400 text-xs">
                        <i class="fa-solid fa-folder-open text-slate-300 text-3xl mb-2 block"></i>
                        لا توجد طلبات سابقة مسجلة بهذا الرقم القومي.<br>
                        اضغط على <strong>"+ تقديم مسابقة"</strong> لبدء تقديم جديد.
                    </div>
                `;
            }

            return `
                <div class="space-y-3 animate-fade-in text-xs">
                    
                    <!-- طلبات التقديمات والمسابقات -->
                    ${apps.map(app => {
                        const comps = window.App.Store.get('competitions') || [];
                        const comp = comps.find(c => c.id === app.competitionId) || { stages: [] };
                        const curIdx = comp.stages.findIndex(s => s.id === app.currentStageId);
                        const nextStage = comp.stages[curIdx + 1];
                        const canAdvance = nextStage && (app.status === 'مطلوب أوراق المرحلة التالية' || app.status.includes('مطلوب المرحلة التالية'));

                        return `
                            <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                                <div class="flex items-start justify-between gap-2 pb-2 border-b border-slate-200/80">
                                    <div>
                                        <span class="font-mono text-[10px] text-slate-500 font-bold">#${app.id}</span>
                                        <h4 class="font-bold text-slate-900 text-xs mt-0.5">${app.competitionTitle}</h4>
                                    </div>
                                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                        app.status === 'مكتمل' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                                        app.status === 'قيد مراجعة الدفع' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                                        'bg-blue-50 text-blue-800 border-blue-200'
                                    }">
                                        ${app.status}
                                    </span>
                                </div>

                                <div>
                                    <span class="text-[10px] text-slate-400 block">المرحلة الحالية:</span>
                                    <span class="font-semibold text-slate-800">${app.currentStageName}</span>
                                </div>

                                <!-- رسالة الموظف الأخيرة (FR-5.3 & UC-08) -->
                                <div class="p-2.5 bg-white border border-slate-200 rounded-lg space-y-1">
                                    <span class="text-[10px] text-slate-400 font-bold block flex items-center gap-1">
                                        <i class="fa-solid fa-bell text-amber-600"></i>
                                        <span>آخر إشعار وتحديث من موظف المكتبة:</span>
                                    </span>
                                    <p class="text-slate-800 text-xs leading-relaxed font-medium">
                                        "${app.lastMessage || 'طلبك قيد المتابعة من فريق المكتبة'}"
                                    </p>
                                </div>

                                <!-- الوضع المالي للطلب -->
                                <div class="flex items-center justify-between text-[11px] pt-1">
                                    <span class="text-slate-500">رسوم المرحلة: <strong class="font-mono text-slate-800">${app.stagePrice} ج.م</strong></span>
                                    ${app.remainingDebt > 0 ? `
                                        <span class="text-amber-800 font-bold font-mono">متبقي: ${app.remainingDebt} ج.م</span>
                                    ` : `
                                        <span class="text-emerald-700 font-medium flex items-center gap-1"><i class="fa-solid fa-check text-xs"></i><span>مسدد بالكامل</span></span>
                                    `}
                                </div>

                                <!-- زر رفع أوراق المرحلة التالية إن كانت متاحة وتسمح الحالة -->
                                ${canAdvance ? `
                                    <div class="pt-2 border-t border-slate-200/80">
                                        <button onclick="window.App.Client.showNextStageModal('${app.id}', ${nextStage.id}, '${nextStage.name}', ${nextStage.price})"
                                            class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-2 rounded text-xs transition flex items-center justify-center gap-1.5 shadow-xs">
                                            <i class="fa-solid fa-cloud-arrow-up text-[11px]"></i>
                                            <span>رفع أوراق المرحلة التالية (${nextStage.name})</span>
                                        </button>
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }).join('')}

                    <!-- طلبات الـ CV -->
                    ${cvOrders.map(cv => `
                        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                            <div class="flex items-center justify-between pb-2 border-b border-slate-200/80">
                                <div>
                                    <span class="font-mono text-[10px] text-slate-500 font-bold">#${cv.id}</span>
                                    <h4 class="font-bold text-slate-900 text-xs">طلب سيرة ذاتية (${cv.lang === 'en' ? 'English' : 'عربي'})</h4>
                                </div>
                                <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-700">
                                    ${cv.status}
                                </span>
                            </div>
                            <div class="text-[11px] text-slate-600">
                                المسمى المستهدف: <strong class="text-slate-800">${cv.data?.title || 'عام'}</strong>
                            </div>
                            <div class="flex items-center justify-between text-[11px] font-mono">
                                <span>السعر: ${cv.totalPrice} ج.م</span>
                                ${cv.remainingDebt > 0 ? `
                                    <span class="text-amber-800 font-bold">باقي عند الاستلام: ${cv.remainingDebt} ج.م</span>
                                ` : `
                                    <span class="text-emerald-700 font-medium">خالص الرسوم</span>
                                `}
                            </div>
                        </div>
                    `).join('')}

                </div>
            `;
        },

        // 2. تبويب تقديم مسابقة جديد (FR-5.2)
        renderNewAppTab: function () {
            const comps = (window.App.Store.get('competitions') || []).filter(c => c.active);
            const settings = window.App.Store.get('settings') || {};

            return `
                <form onsubmit="window.App.Client.handleSubmitApplication(event)" class="space-y-3.5 text-xs animate-fade-in">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">اختر المسابقة المفتوحة *</label>
                        <select id="portalCompSelect" class="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-slate-800">
                            ${comps.map(c => `
                                <option value="${c.id}">${c.title} (${c.category}) - ${c.stages[0]?.price || 100} ج.م</option>
                            `).join('')}
                        </select>
                    </div>

                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">الاسم الكامل (ثلاثي أو رباعي) *</label>
                        <input type="text" id="portalClientName" value="${this.session.client?.name || ''}" placeholder="أدخل اسمك كما في بطاقة الرقم القومي" required
                            class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                    </div>

                    <!-- إرشادات الأوراق وحسابات التحويل -->
                    <div class="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                        <span class="text-[11px] font-bold text-slate-800 block">طريقة سداد رسوم المرحلة الأولى:</span>
                        <div class="space-y-1.5 text-[11px]">
                            <label class="flex items-center gap-2 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                                <input type="radio" name="portalPaymentType" value="تحويل إلكتروني" checked class="text-slate-900">
                                <div>
                                    <span class="font-bold text-slate-900 block">تحويل إلكتروني (فودافون كاش / إنستا باي)</span>
                                    <span class="text-[10px] text-slate-500 font-mono">كاش: ${settings.vodafoneCashNumber || '01012345678'} | إنستا: ${settings.instaPayAddress || 'library@instapay'}</span>
                                </div>
                            </label>

                            <label class="flex items-center gap-2 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                                <input type="radio" name="portalPaymentType" value="كاش بالمكتبة" class="text-slate-900">
                                <div>
                                    <span class="font-bold text-slate-900 block">سأدفع كاش بالمكتبة عند الحضور</span>
                                    <span class="text-[10px] text-slate-500">حجز الطلب والحضور للمكتبة لإتمام التقديم</span>
                                </div>
                            </label>
                        </div>
                    </div>

                    <!-- رفع المستندات المبدئية -->
                    <div class="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                        <span class="text-[11px] font-bold text-slate-800 block">المستندات المطلوبة (صورة البطاقة + سكرين التحويل):</span>
                        
                        <div>
                            <label class="block text-[11px] font-medium text-slate-700 mb-1">صورة بطاقة الرقم القومي (وجه/ظهر) *</label>
                            <input type="file" id="portalAppFile" accept="image/*,.pdf" onchange="window.App.Client.handleFilePreview(this, 'portalAppFilePreview')"
                                class="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-white file:text-slate-700 file:border file:border-slate-200 hover:file:bg-slate-100 cursor-pointer">
                            <div id="portalAppFilePreview"></div>
                        </div>

                        <div>
                            <label class="block text-[11px] font-medium text-slate-700 mb-1">سكرين شوت إيصال التحويل (اختياري عند الدفع كاش)</label>
                            <input type="file" id="portalAppReceipt" accept="image/*,.pdf" onchange="window.App.Client.handleFilePreview(this, 'portalAppReceiptPreview')"
                                class="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-white file:text-slate-700 file:border file:border-slate-200 hover:file:bg-slate-100 cursor-pointer">
                            <div id="portalAppReceiptPreview"></div>
                        </div>
                    </div>

                    <!-- حساب الموقع الحكومي (اختياري) -->
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] text-slate-500 mb-0.5">إيميل الحساب القديم (إن وجد)</label>
                            <input type="text" id="portalGovEmail" placeholder="اختياري" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded text-[11px] font-mono">
                        </div>
                        <div>
                            <label class="block text-[10px] text-slate-500 mb-0.5">كلمة المرور القديمة</label>
                            <input type="password" id="portalGovPassword" placeholder="اختياري" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded text-[11px] font-mono">
                        </div>
                    </div>

                    <button type="submit" class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 rounded-lg text-xs transition shadow-xs mt-2">
                        إرسال طلب التقديم للمكتبة
                    </button>
                </form>
            `;
        },

        // 3. تبويب طلب سيرة ذاتية (CV) من البوابة
        renderNewCvTab: function (settings) {
            const cvPrice = settings.cvPrice || 80;
            const deposit = cvPrice * ((settings.cvDepositPercent || 50) / 100);

            return `
                <form onsubmit="window.App.Client.handleSubmitCvOrder(event)" class="space-y-3 text-xs animate-fade-in">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">اسمك بالكامل (كما يظهر بالـ CV) *</label>
                        <input type="text" id="portalCvName" value="${this.session.client?.name || ''}" required
                            class="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">لغة السيرة الذاتية</label>
                            <select id="portalCvLang" class="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs">
                                <option value="en">English (إنجليزي)</option>
                                <option value="ar">العربية</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">المسمى الوظيفي المطلوب</label>
                            <input type="text" id="portalCvTitle" placeholder="مثال: مهندس ميكانيكا" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs">
                        </div>
                    </div>

                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">المؤهل الدراسي وسنة التخرج</label>
                        <input type="text" id="portalCvEducation" placeholder="بكالوريوس هندسة - جامعة حلوان 2024" class="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs">
                    </div>

                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">الخبرات والتدريبات السابقة</label>
                        <textarea id="portalCvExperience" rows="2" placeholder="الشركات والوظائف السابقة وفترات العمل..." class="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"></textarea>
                    </div>

                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">المهارات واللغات</label>
                        <input type="text" id="portalCvSkills" placeholder="مهارات الكمبيوتر، إتقان اللغة الإنجليزية..." class="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs">
                    </div>

                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">صورة شخصية للـ CV أو مسودة قديمة (اختياري)</label>
                        <input type="file" id="portalCvPhoto" accept="image/*,.pdf" onchange="window.App.Client.handleFilePreview(this, 'portalCvPhotoPreview')"
                            class="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-white file:text-slate-700 file:border file:border-slate-200 hover:file:bg-slate-100 cursor-pointer">
                        <div id="portalCvPhotoPreview"></div>
                    </div>

                    <!-- تفاصيل السداد والعربون -->
                    <div class="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-[11px]">
                        <div class="flex items-center justify-between font-bold text-slate-900">
                            <span>تكلفة الـ CV: ${cvPrice} ج.م</span>
                            <span class="text-emerald-800">العربون المطلوب: ${deposit} ج.م</span>
                        </div>
                        <p class="text-slate-500 text-[10px] leading-tight">
                            يرجى تحويل مبلغ العربون (${deposit} ج.م) على فودافون كاش: <span class="font-mono font-bold text-slate-800">${settings.vodafoneCashNumber || '01012345678'}</span>
                        </p>
                    </div>

                    <button type="submit" class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 rounded-lg text-xs transition shadow-xs mt-1">
                        إرسال بيانات الـ CV وتأكيد الحجز
                    </button>
                </form>
            `;
        },

        // 4. تبويب التواصل والدعم السريع
        renderContactTab: function (settings) {
            const libraryPhone = settings.phone || '01099887766';
            const cleanPhone = libraryPhone.replace(/[^0-9]/g, '');
            const waNumber = cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone;

            return `
                <div class="space-y-4 animate-fade-in text-xs">
                    <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                        <div class="flex items-center gap-2 pb-2 border-b border-slate-200">
                            <i class="fa-solid fa-map-pin text-slate-600"></i>
                            <div>
                                <h4 class="font-bold text-slate-900">مقر مكتبة المتفوقين</h4>
                                <span class="text-[11px] text-slate-500">${settings.address || 'بجوار مجمع الكليات - شارع الجامعة - مصر'}</span>
                            </div>
                        </div>

                        <div class="space-y-2">
                            <span class="text-[11px] font-bold text-slate-800 block">قنوات التواصل السريعة:</span>
                            
                            <a href="https://wa.me/${waNumber}?text=${encodeURIComponent(`مرحباً مكتبة المتفوقين، أنا العميل (${this.session.client?.name || 'طالب خدمة'}) وأستفسر بخصوص التقديمات.`)}"
                                target="_blank"
                                class="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2.5 px-3 rounded-lg text-xs transition flex items-center justify-center gap-2 shadow-xs">
                                <i class="fa-brands fa-whatsapp text-sm"></i>
                                <span>محادثة واتساب مباشرة مع الموظف</span>
                            </a>

                            <a href="tel:${libraryPhone}"
                                class="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 px-3 rounded-lg text-xs transition flex items-center justify-center gap-2 border border-slate-200">
                                <i class="fa-solid fa-phone text-xs"></i>
                                <span>اتصال هاتفي (${libraryPhone})</span>
                            </a>
                        </div>
                    </div>

                    <div class="p-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-[11px] leading-relaxed">
                        <i class="fa-solid fa-clock ml-1"></i>
                        مواعيد العمل بالمكتبة: يومياً من 08:30 صباحاً حتى 10:00 مساءً عدا الجمعة.
                    </div>
                </div>
            `;
        }
    };

    window.App.Client = Client;
})();
