/**
 * client.js - بوابة العميل المتجاوبة للموبايل (Client Web Portal)
 * المرحلة 6 - تغطية المتطلبات: FR-5.1, FR-5.2, FR-5.3 وحالات الاستخدام UC-03, UC-08
 * ستايل برودكت نظيف ومريح للعين (Human Product Design - Mobile First)
 */

(function () {
    window.App = window.App || {};
    const CLIENT_SESSION_STORAGE_KEY = 'library_demo_client_session';
    const esc = value => window.App.Security.escapeHtml(value);
    const safeId = value => window.App.Security.safeIdentifier(value);

    const Client = {
        session: null, // { email, clientId, client, isNew }
        activeTab: 'new_app', // 'my_apps', 'new_app', 'new_cv', 'contact'
        selectedCompId: null,
        pendingOtpEmail: '',
        pendingOtpCode: '',
        suppressStoreRender: false,

        init: function () {
            try {
                const storedSession = localStorage.getItem(CLIENT_SESSION_STORAGE_KEY);
                if (storedSession) {
                    const parsedSession = JSON.parse(storedSession);
                    this.session = parsedSession && parsedSession.email
                        ? { email: parsedSession.email.toLowerCase().trim(), clientId: parsedSession.clientId || null }
                        : null;
                }
            } catch (err) {
                console.warn('تعذر استعادة جلسة العميل المحفوظة:', err);
                try {
                    localStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
                } catch (removeErr) {
                    console.warn('تعذر حذف جلسة العميل غير الصالحة:', removeErr);
                }
                this.session = null;
            }

            this.syncLiveClient();
            this.persistSession();
            this.bindEvents();
        },

        persistSession: function () {
            try {
                if (this.session) {
                    const sessionIdentity = {
                        email: (this.session.email || '').toLowerCase().trim(),
                        clientId: this.session.client?.id || this.session.clientId || null
                    };
                    localStorage.setItem(CLIENT_SESSION_STORAGE_KEY, JSON.stringify(sessionIdentity));
                } else {
                    localStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
                }
            } catch (err) {
                console.warn('تعذر حفظ جلسة العميل:', err);
            }
        },

        syncLiveClient: function () {
            if (!this.session) return;

            const clients = window.App.Store.get('clients') || [];
            const clientId = this.session.client?.id || this.session.clientId;
            const previousClientId = this.session.clientId || this.session.client?.id || null;
            const previousIsNew = Boolean(this.session.isNew);
            const liveClient = (clientId && clients.find(client => client.id === clientId)) ||
                (this.session.email && clients.find(client => (client.email || '').toLowerCase().trim() === this.session.email.toLowerCase().trim())) ||
                null;

            if (liveClient) {
                this.session.client = liveClient;
                this.session.clientId = liveClient.id;
                this.session.isNew = false;
            } else {
                this.session.client = null;
                this.session.clientId = null;
                this.session.isNew = true;
            }

            if (previousClientId !== this.session.clientId || previousIsNew !== this.session.isNew) {
                this.persistSession();
            }
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                if (!this.suppressStoreRender && window.App.router && window.App.router.currentView === 'client') {
                    this.render();
                }
            });
        },

        requestClientOtp: function (e) {
            if (e) e.preventDefault();
            const emailInput = document.getElementById('clientOtpEmail');
            const email = (emailInput?.value || this.pendingOtpEmail || '').toLowerCase().trim();
            const result = window.App.Store.requestClientOtp(email);
            if (!result.success) {
                window.App.showToast(result.error, 'error');
                return;
            }

            this.pendingOtpEmail = result.email;
            this.pendingOtpCode = result.code;
            this.render();
            window.App.showToast(`تم إرسال كود التحقق إلى ${result.email}`, 'success');
        },

        quickDemoOtp: function () {
            this.pendingOtpEmail = 'mahmoud@example.com';
            const result = window.App.Store.requestClientOtp(this.pendingOtpEmail);
            if (!result.success) {
                window.App.showToast(result.error, 'error');
                return;
            }

            this.pendingOtpCode = result.code;
            this.render();
            window.App.showToast('تم إنشاء كود تجريبي لبريد محمود', 'success');
        },

        copyOtpAndFill: function () {
            const codeInput = document.getElementById('clientOtpCode');
            if (codeInput) {
                codeInput.value = this.pendingOtpCode;
                codeInput.focus();
            }
            if (navigator.clipboard && this.pendingOtpCode) {
                navigator.clipboard.writeText(this.pendingOtpCode).catch(() => {});
            }
        },

        verifyClientOtp: function (e) {
            e.preventDefault();
            const code = document.getElementById('clientOtpCode')?.value || '';
            const result = window.App.Store.verifyClientOtp(this.pendingOtpEmail, code);
            if (!result.success) {
                if (result.locked) {
                    this.pendingOtpCode = '';
                    this.render();
                }
                window.App.showToast(result.error, 'error');
                return;
            }

            this.session = {
                email: result.email,
                clientId: result.clientId,
                client: result.client,
                isNew: result.isNew
            };
            this.pendingOtpCode = '';
            this.persistSession();
            this.syncLiveClient();
            this.render();
            window.App.showToast(result.client ? `مرحباً بك، ${result.client.name}` : 'تم تأكيد بريدك الإلكتروني', 'success');
        },

        changeOtpEmail: function () {
            this.pendingOtpEmail = '';
            this.pendingOtpCode = '';
            window.App.Store.clientOtps = {};
            this.render();
        },

        establishCheckoutSession: function (client) {
            this.session = {
                email: (client.email || '').toLowerCase().trim(),
                clientId: client.id,
                client,
                isNew: false
            };
            this.persistSession();
        },

        logout: function () {
            this.session = null;
            this.pendingOtpEmail = '';
            this.pendingOtpCode = '';
            this.persistSession();
            window.App.showToast('تم تسجيل الخروج من بوابة العميل', 'info');
            this.setTab('my_apps');
        },

        setTab: function (tab) {
            const tabRoutes = {
                my_apps: '#/my-apps',
                new_app: '#/new-app',
                new_cv: '#/new-cv',
                contact: '#/contact'
            };
            const route = tabRoutes[tab];
            if (route && window.App.router) {
                window.App.router.navigate(route);
            }
        },

        // تقديم طلب مسابقة جديد من البوابة (FR-5.2)
        handleSubmitApplication: async function (e) {
            e.preventDefault();
            const compId = document.getElementById('portalCompSelect').value;
            const clientName = document.getElementById('portalClientName').value.trim();
            const email = document.getElementById('portalClientEmail').value.toLowerCase().trim();
            const phone = document.getElementById('portalClientPhone').value.trim();
            const paymentType = document.querySelector('input[name="portalPaymentType"]:checked')?.value || 'تحويل إلكتروني';
            const govEmail = document.getElementById('portalGovEmail').value.trim();
            const govPassword = document.getElementById('portalGovPassword').value.trim();

            if (!clientName || !email || !phone) {
                window.App.showToast('الاسم والبريد الإلكتروني ورقم التليفون مطلوبة', 'error');
                return;
            }

            const comps = window.App.Store.get('competitions') || [];
            const comp = comps.find(c => c.id === compId);
            if (!comp) return;

            const submitButton = e.submitter || e.currentTarget.querySelector('button[type="submit"]');
            if (submitButton?.disabled) return;
            if (submitButton) submitButton.disabled = true;

            const normalizedEmail = email.toLowerCase().trim();
            const existingClient = (window.App.Store.get('clients') || []).find(client =>
                (client.email || '').toLowerCase().trim() === normalizedEmail
            );
            const sessionEmail = (this.session?.email || '').toLowerCase().trim();
            const shouldAuthenticate = !existingClient || (this.session && sessionEmail === normalizedEmail);
            let client = null;

            const stage1 = comp.stages[0] || { id: 1, name: 'المرحلة الأولى', price: 100 };
            const isOnlineTransfer = paymentType === 'تحويل إلكتروني';
            const uploadedAt = new Date().toLocaleDateString('ar-EG');
            const attachments = [];
            const fileInput = document.getElementById('portalAppFile');
            const receiptInput = document.getElementById('portalAppReceipt');

            for (const [input, fallbackName, fallbackUrl] of [
                [fileInput, 'صورة_البطاقة_الشخصية.jpg', 'https://placehold.co/400x250/png?text=National+ID'],
                ...(isOnlineTransfer ? [[receiptInput, 'إيصال_التحويل_الإلكتروني.jpg', 'https://placehold.co/300x500/png?text=Payment+Receipt']] : [])
            ]) {
                const file = input?.files?.[0];
                if (!file) {
                    if (input === fileInput || isOnlineTransfer) attachments.push({ name: fallbackName, url: fallbackUrl, uploadedAt });
                    continue;
                }
                const validation = window.App.Security.validateFile(file);
                if (!validation.ok) {
                    window.App.showToast(validation.error, 'error');
                    if (submitButton) submitButton.disabled = false;
                    return;
                }
                const url = await window.App.Security.fileToStorableUrl(file, fallbackUrl);
                attachments.push({ name: file.name, url, uploadedAt });
            }

            if (shouldAuthenticate) {
                this.suppressStoreRender = true;
                try {
                    client = window.App.Store.upsertClientByEmail({ email, name: clientName, phone });
                } finally {
                    this.suppressStoreRender = false;
                }
            }

            this.suppressStoreRender = true;
            try {
                const app = window.App.Store.createApplication({
                    competitionId: comp.id,
                    competitionTitle: comp.title,
                    clientName: clientName,
                    email: email,
                    clientId: client?.id || existingClient?.id || null,
                    phone: phone,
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
                    attachments
                });
                this.suppressStoreRender = false;

                if (shouldAuthenticate) {
                    this.establishCheckoutSession(client);
                    this.pendingOtpEmail = '';
                    this.pendingOtpCode = '';
                    this.syncLiveClient();
                    window.App.showToast(`تم إرسال طلب التقديم #${app.id} بنجاح!`, 'success');
                } else {
                    if (this.session) {
                        this.session = null;
                        this.persistSession();
                    }
                    this.pendingOtpEmail = normalizedEmail;
                    this.pendingOtpCode = '';
                    window.App.showToast('تم تسجيل طلبك بنجاح وربطه بحسابك! أدخل كود التحقق (OTP) لاستعراض سجل طلباتك.', 'success');
                }
                this.setTab('my_apps');
            } catch (err) {
                this.suppressStoreRender = false;
                if (submitButton) submitButton.disabled = false;
                window.App.showToast(err.message, 'error');
            }
        },

        // طلب سيرة ذاتية (CV) من البوابة (FR-3.1)
        handleSubmitCvOrder: async function (e) {
            e.preventDefault();
            const clientName = document.getElementById('portalCvName').value.trim();
            const email = document.getElementById('portalCvEmail').value.toLowerCase().trim();
            const phone = document.getElementById('portalCvPhone').value.trim();
            const lang = document.getElementById('portalCvLang').value;
            const title = document.getElementById('portalCvTitle').value.trim();
            const education = document.getElementById('portalCvEducation').value.trim();
            const experience = document.getElementById('portalCvExperience').value.trim();
            const skills = document.getElementById('portalCvSkills').value.trim();
            const settings = window.App.Store.get('settings') || {};

            if (!clientName || !email || !phone) {
                window.App.showToast('الاسم والبريد الإلكتروني ورقم التليفون مطلوبة', 'error');
                return;
            }

            const submitButton = e.submitter || e.currentTarget.querySelector('button[type="submit"]');
            if (submitButton?.disabled) return;
            if (submitButton) submitButton.disabled = true;

            const normalizedEmail = email.toLowerCase().trim();
            const existingClient = (window.App.Store.get('clients') || []).find(client =>
                (client.email || '').toLowerCase().trim() === normalizedEmail
            );
            const sessionEmail = (this.session?.email || '').toLowerCase().trim();
            const shouldAuthenticate = !existingClient || (this.session && sessionEmail === normalizedEmail);
            let client = null;

            const cvPrice = settings.cvPrice || 80;
            const deposit = cvPrice * ((settings.cvDepositPercent || 50) / 100);

            const photoInput = document.getElementById('portalCvPhoto');
            let avatarUrl = '';
            let avatarFileName = '';
            if (photoInput && photoInput.files && photoInput.files[0]) {
                const photoFile = photoInput.files[0];
                const validation = window.App.Security.validateFile(photoFile);
                if (!validation.ok) {
                    window.App.showToast(validation.error, 'error');
                    if (submitButton) submitButton.disabled = false;
                    return;
                }
                avatarFileName = photoFile.name;
                avatarUrl = await window.App.Security.fileToStorableUrl(photoFile, 'https://placehold.co/200x200/png?text=Photo');
            }

            if (shouldAuthenticate) {
                this.suppressStoreRender = true;
                try {
                    client = window.App.Store.upsertClientByEmail({ email, name: clientName, phone });
                } finally {
                    this.suppressStoreRender = false;
                }
            }

            this.suppressStoreRender = true;
            try {
                const cvOrder = window.App.Store.createCvOrder({
                    clientName: clientName,
                    email: email,
                    clientId: client?.id || existingClient?.id || null,
                    phone: phone,
                    lang: lang,
                    totalPrice: cvPrice,
                    depositPaid: deposit,
                    paymentMethod: 'فودافون كاش',
                    status: 'قيد المراجعة',
                    avatarUrl: avatarUrl || undefined,
                    avatarFileName: avatarFileName || undefined,
                    data: {
                        title: title || 'لم يحدد',
                        education: education || 'لم يحدد',
                        experience: experience || 'لا توجد خبرات سابقة',
                        skills: skills || 'مهارات عامة',
                        courses: 'لم تسجل كورسات'
                    }
                });
                this.suppressStoreRender = false;

                if (shouldAuthenticate) {
                    this.establishCheckoutSession(client);
                    this.pendingOtpEmail = '';
                    this.pendingOtpCode = '';
                    this.syncLiveClient();
                    window.App.showToast(`تم إرسال بيانات الـ CV #${cvOrder.id} بنجاح! جاري المراجعة والتنفيذ.`, 'success');
                } else {
                    if (this.session) {
                        this.session = null;
                        this.persistSession();
                    }
                    this.pendingOtpEmail = normalizedEmail;
                    this.pendingOtpCode = '';
                    window.App.showToast('تم تسجيل طلبك بنجاح وربطه بحسابك! أدخل كود التحقق (OTP) لاستعراض سجل طلباتك.', 'success');
                }
                this.setTab('my_apps');
            } catch (err) {
                this.suppressStoreRender = false;
                if (submitButton) submitButton.disabled = false;
                window.App.showToast(err.message, 'error');
            }
        },

        // معاينة الملفات الحقيقية المرفوعة (صور أو PDF)
        handleFilePreview: async function (input, previewId) {
            const previewEl = document.getElementById(previewId);
            if (!previewEl) return;
            previewEl.innerHTML = '';
            const file = input?.files?.[0];
            if (!file) return;
            const validation = window.App.Security.validateFile(file);
            if (!validation.ok) {
                input.value = '';
                window.App.showToast(validation.error, 'error');
                return;
            }

            const sizeKb = (file.size / 1024).toFixed(0);
            const previewUrl = validation.isImage
                ? await window.App.Security.fileToStorableUrl(file, '')
                : '';
            if (validation.isImage && !previewUrl) {
                input.value = '';
                window.App.showToast('تعذر تجهيز معاينة الصورة. جرّب صورة أصغر أو بصيغة مدعومة.', 'error');
                return;
            }
            previewEl.innerHTML = `
                <div class="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2.5 mt-2 animate-fade-in text-right">
                    ${validation.isImage
                        ? `<img src="${esc(window.App.Security.safeUrl(previewUrl, ''))}" alt="" class="w-10 h-10 object-cover rounded border border-slate-200 shrink-0">`
                        : '<i class="fa-solid fa-file-pdf text-red-600 text-2xl shrink-0"></i>'}
                    <div class="truncate leading-tight flex-1">
                        <span class="font-bold text-[11px] text-slate-800 block truncate">${esc(file.name)}</span>
                        <span class="text-[10px] text-emerald-700 font-mono"><i class="fa-solid fa-check text-[10px] ml-1"></i>${validation.isPdf ? 'مستند PDF' : 'جاهز للمعاينة'} (${sizeKb} KB)</span>
                    </div>
                </div>
            `;
        },

        // فتح نافذة رفع أوراق المرحلة التالية (Modal بديل prompt)
        showNextStageModal: function (appId, nextStageId) {
            const app = (window.App.Store.get('applications') || []).find(item => item.id === appId);
            const competition = app && (window.App.Store.get('competitions') || []).find(item => item.id === app.competitionId);
            const nextStage = competition && (competition.stages || []).find(stage => String(stage.id) === String(nextStageId));
            if (!app || !nextStage) return;
            const modal = document.getElementById('clientNextStageModal');
            if (modal) {
                document.getElementById('clientNextAppId').value = safeId(appId);
                document.getElementById('clientNextStageId').value = String(nextStage.id);
                document.getElementById('clientNextStageTitle').textContent = nextStage.name;
                document.getElementById('clientNextStageFee').textContent = nextStage.price + ' ج.م';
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

        saveNextStageUpload: async function (e) {
            e.preventDefault();
            const submitButton = e.submitter || e.currentTarget.querySelector('button[type="submit"]');
            if (submitButton?.disabled) return;
            if (submitButton) submitButton.disabled = true;
            const appId = document.getElementById('clientNextAppId').value;
            const stageId = parseInt(document.getElementById('clientNextStageId').value) || 2;
            const method = document.getElementById('clientNextMethod').value;
            const fileInput = document.getElementById('clientNextStageFile');
            const receiptInput = document.getElementById('clientNextStageReceipt');

            try {
                const uploadedAt = new Date().toLocaleDateString('ar-EG');
                const attachments = [];
                const documentFile = fileInput?.files?.[0];
                if (documentFile) {
                    const validation = window.App.Security.validateFile(documentFile);
                    if (!validation.ok) throw new Error(validation.error);
                    attachments.push({
                        name: documentFile.name,
                        url: await window.App.Security.fileToStorableUrl(documentFile, 'https://placehold.co/400x250/png?text=Next+Stage+Docs'),
                        uploadedAt
                    });
                } else {
                    attachments.push({ name: 'أوراق_المرحلة_المرفوعة.pdf', url: 'https://placehold.co/400x250/png?text=Next+Stage+Docs', uploadedAt });
                }

                const receiptFile = receiptInput?.files?.[0];
                let proof = { url: 'https://placehold.co/300x500/png?text=Stage+Receipt', name: 'إيصال_تحويل_المرحلة_التالية.jpg' };
                if (receiptFile) {
                    const validation = window.App.Security.validateFile(receiptFile);
                    if (!validation.ok) throw new Error(validation.error);
                    proof = {
                        name: receiptFile.name,
                        url: await window.App.Security.fileToStorableUrl(receiptFile, proof.url)
                    };
                }

                window.App.Store.clientSubmitNextStage(appId, stageId, method, attachments, proof);
                window.App.showToast('تم رفع مستندات المرحلة التالية بنجاح، وستتم مراجعتها من قِبل المكتبة فوراً', 'success');
                this.closeNextStageModal();
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        },

        // رسم شاشة بوابة العميل
        render: function () {
            this.syncLiveClient();

            const container = document.getElementById('view-client');
            if (!container) return;

            this.renderDashboardView(container);
        },

        // شاشة بوابة العميل للزائر والعميل المسجل
        renderDashboardView: function (container) {
            const session = this.session;
            const sessionEmail = (session?.email || '').toLowerCase().trim();
            const sessionClientId = session?.clientId || session?.client?.id || null;
            const apps = (window.App.Store.get('applications') || []).filter(app =>
                (sessionClientId && app.clientId === sessionClientId) ||
                (sessionEmail && (app.email || '').toLowerCase().trim() === sessionEmail)
            );

            const cvOrders = (window.App.Store.get('cvOrders') || []).filter(order =>
                (sessionClientId && (order.clientId === sessionClientId || order.client?.id === sessionClientId)) ||
                (sessionEmail && (order.email || '').toLowerCase().trim() === sessionEmail)
            );

            const settings = window.App.Store.get('settings') || {};
            const client = session?.client || {
                name: '',
                email: sessionEmail,
                phone: '',
                totalDebt: 0
            };
            const tab = this.activeTab;

            container.innerHTML = `
                <div class="w-full max-w-4xl mx-auto my-4 md:my-6 pb-24 md:pb-6 space-y-4">
                    <div class="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col min-h-[560px]">

                    <!-- هيدر الكمبيوتر مع تبويبات بوابة العميل -->
                    <header class="hidden md:flex bg-white border-b border-slate-200 px-5 py-3 items-center justify-between gap-4">
                        <div class="flex items-center gap-2.5">
                            <div class="w-9 h-9 rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center font-bold text-xs">
                                <i class="fa-solid fa-user"></i>
                            </div>
                            <div class="leading-tight min-w-0">
                                ${session
                                    ? `<h3 class="font-bold text-sm text-slate-900 truncate max-w-[180px]">${esc(client.name || 'مرحباً بك')}</h3><span class="text-[11px] text-slate-500 font-mono block truncate max-w-[220px]">${esc(session.email)}</span>`
                                    : '<h3 class="font-bold text-sm text-slate-900">مرحباً بك في مكتبة المتفوقين</h3><span class="text-[11px] text-slate-500">قدّم طلبك وتابعه بسهولة</span>'}
                            </div>
                        </div>

                        <nav class="flex items-center gap-1" aria-label="تبويبات بوابة العميل">
                            <button onclick="window.App.Client.setTab('my_apps')" class="px-3 py-2 rounded-lg text-xs font-semibold transition ${tab === 'my_apps' ? 'bg-blue-50 text-[#1E40AF]' : 'text-slate-600 hover:bg-slate-100'}">
                                ${session ? `طلباتي (${apps.length + cvOrders.length})` : 'طلباتي'}
                            </button>
                            <button onclick="window.App.Client.setTab('new_app')" class="px-3 py-2 rounded-lg text-xs font-semibold transition ${tab === 'new_app' ? 'bg-blue-50 text-[#1E40AF]' : 'text-slate-600 hover:bg-slate-100'}">
                                تقديم مسابقة
                            </button>
                            <button onclick="window.App.Client.setTab('new_cv')" class="px-3 py-2 rounded-lg text-xs font-semibold transition ${tab === 'new_cv' ? 'bg-blue-50 text-[#1E40AF]' : 'text-slate-600 hover:bg-slate-100'}">
                                طلب CV
                            </button>
                            <button onclick="window.App.Client.setTab('contact')" class="px-3 py-2 rounded-lg text-xs font-semibold transition ${tab === 'contact' ? 'bg-blue-50 text-[#1E40AF]' : 'text-slate-600 hover:bg-slate-100'}">
                                تواصل
                            </button>
                        </nav>

                        ${session
                            ? `<button onclick="window.App.Client.logout()" class="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 transition" title="تسجيل الخروج"><i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i><span>تسجيل الخروج</span></button>`
                            : `<button onclick="window.App.Client.setTab('my_apps')" class="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition">دخول / طلباتي</button>`}
                    </header>

                    <!-- هيدر الموبايل -->
                    <header class="flex md:hidden bg-slate-900 text-white p-4 items-center justify-between gap-3">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="w-8 h-8 rounded-full bg-slate-800 text-slate-200 border border-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                                <i class="fa-solid fa-user" aria-hidden="true"></i>
                            </div>
                            <div class="leading-tight min-w-0">
                                ${session
                                    ? `<h3 class="font-bold text-xs truncate max-w-[220px]">${esc(client.name || 'مرحباً بك')}</h3><span class="text-[10px] text-slate-400 font-mono block truncate max-w-[220px]">${esc(session.email)}</span>`
                                    : '<h3 class="font-bold text-xs">مرحباً بك في مكتبة المتفوقين</h3>'}
                            </div>
                        </div>
                        ${session
                            ? `<button onclick="window.App.Client.logout()" class="w-10 h-10 flex items-center justify-center shrink-0 text-slate-300 hover:text-white rounded-lg transition" title="تسجيل الخروج" aria-label="تسجيل الخروج"><i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i></button>`
                            : `<button onclick="window.App.Client.setTab('my_apps')" class="shrink-0 rounded-lg px-2.5 py-2 text-[10px] font-semibold text-slate-100 hover:bg-slate-800 transition">دخول / طلباتي</button>`}
                    </header>

                    <!-- تنبيه المديونية إن وجدت (FR-5.3) -->
                    ${client.totalDebt > 0 ? `
                        <div class="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex items-center justify-between">
                            <span class="flex items-center gap-1.5 font-semibold">
                                <i class="fa-solid fa-triangle-exclamation text-amber-700 text-xs"></i>
                                <span>متبقي عليك للمكتبة:</span>
                            </span>
                            <span class="font-mono font-bold text-sm text-amber-950">${esc(client.totalDebt)} ج.م</span>
                        </div>
                    ` : ''}

                    <!-- محتوى التبويب المختار -->
                    <div class="p-4 md:p-6 flex-1 space-y-4">
                        ${tab === 'my_apps' ? (!session ? this.renderOtpLoginView() : this.renderMyAppsTab(apps, cvOrders)) : ''}
                        ${tab === 'new_app' ? this.renderNewAppTab() : ''}
                        ${tab === 'new_cv' ? this.renderNewCvTab(settings) : ''}
                        ${tab === 'contact' ? this.renderContactTab(settings) : ''}
                    </div>

                    </div>

                <!-- Bottom Navigation لبوابة العميل على الموبايل -->
                <nav id="clientBottomNav" class="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-1 pt-1 pb-[env(safe-area-inset-bottom)]" aria-label="تبويبات بوابة العميل">
                    <div class="grid grid-cols-4 items-stretch">
                        <button onclick="window.App.Client.setTab('my_apps')" class="min-h-14 flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition ${tab === 'my_apps' ? 'text-[#1E40AF]' : 'text-slate-500'}">
                            <i class="fa-solid fa-folder-open text-base" aria-hidden="true"></i><span>طلباتي</span>
                        </button>
                        <button onclick="window.App.Client.setTab('new_app')" class="min-h-14 flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition ${tab === 'new_app' ? 'text-[#1E40AF]' : 'text-slate-500'}">
                            <i class="fa-solid fa-file-circle-plus text-base" aria-hidden="true"></i><span>تقديم</span>
                        </button>
                        <button onclick="window.App.Client.setTab('new_cv')" class="min-h-14 flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition ${tab === 'new_cv' ? 'text-[#1E40AF]' : 'text-slate-500'}">
                            <i class="fa-solid fa-file-lines text-base" aria-hidden="true"></i><span>طلب CV</span>
                        </button>
                        <button onclick="window.App.Client.setTab('contact')" class="min-h-14 flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition ${tab === 'contact' ? 'text-[#1E40AF]' : 'text-slate-500'}">
                            <i class="fa-solid fa-comment-dots text-base" aria-hidden="true"></i><span>تواصل</span>
                        </button>
                    </div>
                </nav>

                <!-- Modal رفع أوراق المرحلة التالية (FR-5.3 & UC-08) -->
                <div id="clientNextStageModal" class="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 hidden items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div class="bg-white rounded-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-4 sm:p-5 shadow-xl border border-slate-200 animate-scale-in text-right">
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
                <div class="w-full max-w-4xl mx-auto mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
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
                </div>
            `;
        },

        renderOtpLoginView: function () {
            return `
                <section class="w-full max-w-xl mx-auto my-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-sm">
                    <div class="text-center mb-6">
                        <div class="w-12 h-12 rounded-xl bg-blue-50 text-[#1E40AF] flex items-center justify-center text-xl mx-auto mb-3">
                            <i class="fa-solid fa-envelope-circle-check" aria-hidden="true"></i>
                        </div>
                        <h2 class="text-lg font-bold text-slate-900">الدخول إلى طلباتي</h2>
                        <p class="text-sm text-slate-500 mt-1">استخدم بريدك الإلكتروني لاستعراض طلباتك ومتابعتها.</p>
                    </div>

                    <form onsubmit="window.App.Client.requestClientOtp(event)" class="space-y-3">
                        <div>
                            <label for="clientOtpEmail" class="block font-semibold text-slate-700 mb-1">البريد الإلكتروني</label>
                        <input type="email" id="clientOtpEmail" value="${esc(this.pendingOtpEmail)}" autocomplete="email" required placeholder="name@example.com"
                                class="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:bg-white focus:outline-none focus:border-[#1E40AF]">
                        </div>
                        <button type="submit" class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 rounded-lg text-sm transition">
                            إرسال كود التحقق (OTP)
                        </button>
                        <button type="button" onclick="window.App.Client.quickDemoOtp()" class="w-full text-slate-600 hover:text-[#1E40AF] py-2 text-xs font-semibold transition">
                            تجربة سريعة: mahmoud@example.com
                        </button>
                    </form>

                    ${this.pendingOtpCode ? `
                        <div class="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-950">
                            <p class="font-semibold">محاكاة رسالة البريد الإلكتروني</p>
                            <p class="mt-1">كود التحقق الخاص بك هو <strong class="font-mono text-lg tracking-widest">${esc(this.pendingOtpCode)}</strong></p>
                            <button type="button" onclick="window.App.Client.copyOtpAndFill()" class="mt-3 rounded-lg bg-white border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 transition">
                                نسخ وتعبئة الكود تلقائياً
                            </button>
                        </div>

                        <form onsubmit="window.App.Client.verifyClientOtp(event)" class="mt-4 space-y-3">
                            <div>
                                <label for="clientOtpCode" class="block font-semibold text-slate-700 mb-1">كود التحقق المكوّن من 6 أرقام</label>
                                <input type="text" id="clientOtpCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required
                                    class="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-center text-lg font-mono tracking-[0.5em] focus:bg-white focus:outline-none focus:border-[#1E40AF]">
                            </div>
                            <button type="submit" class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-lg text-sm transition">تأكيد الدخول</button>
                            <button type="button" onclick="window.App.Client.changeOtpEmail()" class="w-full text-slate-500 hover:text-slate-800 py-2 text-xs font-semibold transition">تغيير الإيميل</button>
                        </form>
                    ` : ''}
                </section>
            `;
        },

        // 1. تبويب طلباتي (المسابقات وطلبات الـ CV)
        renderMyAppsTab: function (apps, cvOrders) {
            if (apps.length === 0 && cvOrders.length === 0) {
                return `
                    <div class="text-center py-12 text-slate-400 text-xs">
                        <i class="fa-solid fa-folder-open text-slate-300 text-3xl mb-2 block"></i>
                        لا توجد طلبات سابقة مرتبطة بهذا البريد الإلكتروني.<br>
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
                                        <span class="font-mono text-[10px] text-slate-500 font-bold">#${esc(app.id)}</span>
                                        <h4 class="font-bold text-slate-900 text-xs mt-0.5">${esc(app.competitionTitle)}</h4>
                                    </div>
                                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                        app.status === 'مكتمل' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                                        app.status === 'قيد مراجعة الدفع' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                                        'bg-blue-50 text-blue-800 border-blue-200'
                                    }">
                                        ${esc(app.status)}
                                    </span>
                                </div>

                                <div>
                                    <span class="text-[10px] text-slate-400 block">المرحلة الحالية:</span>
                                    <span class="font-semibold text-slate-800">${esc(app.currentStageName)}</span>
                                </div>

                                <!-- رسالة الموظف الأخيرة (FR-5.3 & UC-08) -->
                                <div class="p-2.5 bg-white border border-slate-200 rounded-lg space-y-1">
                                    <span class="text-[10px] text-slate-400 font-bold block flex items-center gap-1">
                                        <i class="fa-solid fa-bell text-amber-600"></i>
                                        <span>آخر إشعار وتحديث من موظف المكتبة:</span>
                                    </span>
                                    <p class="text-slate-800 text-xs leading-relaxed font-medium">
                                        "${esc(app.lastMessage || 'طلبك قيد المتابعة من فريق المكتبة')}"
                                    </p>
                                </div>

                                <!-- الوضع المالي للطلب -->
                                <div class="flex items-center justify-between text-[11px] pt-1">
                                    <span class="text-slate-500">رسوم المرحلة: <strong class="font-mono text-slate-800">${esc(app.stagePrice)} ج.م</strong></span>
                                    ${app.remainingDebt > 0 ? `
                                        <span class="text-amber-800 font-bold font-mono">متبقي: ${esc(app.remainingDebt)} ج.م</span>
                                    ` : `
                                        <span class="text-emerald-700 font-medium flex items-center gap-1"><i class="fa-solid fa-check text-xs"></i><span>مسدد بالكامل</span></span>
                                    `}
                                </div>

                                <!-- زر رفع أوراق المرحلة التالية إن كانت متاحة وتسمح الحالة -->
                                ${canAdvance ? `
                                    <div class="pt-2 border-t border-slate-200/80">
                                        <button onclick="window.App.Client.showNextStageModal('${safeId(app.id)}', '${safeId(nextStage.id)}')"
                                            class="w-full bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-2 rounded text-xs transition flex items-center justify-center gap-1.5 shadow-xs">
                                            <i class="fa-solid fa-cloud-arrow-up text-[11px]"></i>
                                            <span>رفع أوراق المرحلة التالية (${esc(nextStage.name)})</span>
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
                                    <span class="font-mono text-[10px] text-slate-500 font-bold">#${esc(cv.id)}</span>
                                    <h4 class="font-bold text-slate-900 text-xs">طلب سيرة ذاتية (${cv.lang === 'en' ? 'English' : 'عربي'})</h4>
                                </div>
                                <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-700">
                                    ${esc(cv.status)}
                                </span>
                            </div>
                            <div class="text-[11px] text-slate-600">
                                المسمى المستهدف: <strong class="text-slate-800">${esc(cv.data?.title || 'عام')}</strong>
                            </div>
                            <div class="flex items-center justify-between text-[11px] font-mono">
                                <span>السعر: ${esc(cv.totalPrice)} ج.م</span>
                                ${cv.remainingDebt > 0 ? `
                                    <span class="text-amber-800 font-bold">باقي عند الاستلام: ${esc(cv.remainingDebt)} ج.م</span>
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
                                <option value="${esc(safeId(c.id))}">${esc(c.title)} (${esc(c.category)}) - ${esc(c.stages[0]?.price || 100)} ج.م</option>
                            `).join('')}
                        </select>
                    </div>

                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">الاسم الكامل *</label>
                        <input type="text" id="portalClientName" value="${esc(this.session?.client?.name || '')}" placeholder="أدخل اسمك الكامل" required
                            class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                            <label for="portalClientEmail" class="block font-semibold text-slate-700 mb-1">البريد الإلكتروني *</label>
                            <input type="email" id="portalClientEmail" value="${esc(this.session?.email || this.session?.client?.email || '')}" autocomplete="email" required
                                class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                        </div>
                        <div>
                            <label for="portalClientPhone" class="block font-semibold text-slate-700 mb-1">رقم التليفون / واتساب *</label>
                            <input type="tel" id="portalClientPhone" value="${esc(this.session?.client?.phone || '')}" autocomplete="tel" required
                                class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                        </div>
                    </div>

                    <!-- إرشادات الأوراق وحسابات التحويل -->
                    <div class="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                        <span class="text-[11px] font-bold text-slate-800 block">طريقة سداد رسوم المرحلة الأولى:</span>
                        <div class="space-y-1.5 text-[11px]">
                            <label class="flex items-center gap-2 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                                <input type="radio" name="portalPaymentType" value="تحويل إلكتروني" checked class="text-slate-900">
                                <div>
                                    <span class="font-bold text-slate-900 block">تحويل إلكتروني (فودافون كاش / إنستا باي)</span>
                                    <span class="text-[10px] text-slate-500 font-mono">كاش: ${esc(settings.vodafoneCashNumber || '01012345678')} | إنستا: ${esc(settings.instaPayAddress || 'library@instapay')}</span>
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
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                        <input type="text" id="portalCvName" value="${esc(this.session?.client?.name || '')}" required
                            class="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                            <label for="portalCvEmail" class="block font-semibold text-slate-700 mb-1">البريد الإلكتروني *</label>
                            <input type="email" id="portalCvEmail" value="${esc(this.session?.email || this.session?.client?.email || '')}" autocomplete="email" required
                                class="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                        </div>
                        <div>
                            <label for="portalCvPhone" class="block font-semibold text-slate-700 mb-1">رقم التليفون / واتساب *</label>
                            <input type="tel" id="portalCvPhone" value="${esc(this.session?.client?.phone || '')}" autocomplete="tel" required
                                class="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:border-slate-800">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                            <span>تكلفة الـ CV: ${esc(cvPrice)} ج.م</span>
                            <span class="text-emerald-800">العربون المطلوب: ${esc(deposit)} ج.م</span>
                        </div>
                        <p class="text-slate-500 text-[10px] leading-tight">
                            يرجى تحويل مبلغ العربون (${esc(deposit)} ج.م) على فودافون كاش: <span class="font-mono font-bold text-slate-800">${esc(settings.vodafoneCashNumber || '01012345678')}</span>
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
            const safeTel = cleanPhone ? `tel:${cleanPhone}` : '#';
            const waNumber = cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone;

            return `
                <div class="space-y-4 animate-fade-in text-xs">
                    <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                        <div class="flex items-center gap-2 pb-2 border-b border-slate-200">
                            <i class="fa-solid fa-map-pin text-slate-600"></i>
                            <div>
                                <h4 class="font-bold text-slate-900">مقر مكتبة المتفوقين</h4>
                                <span class="text-[11px] text-slate-500">${esc(settings.address || 'بجوار مجمع الكليات - شارع الجامعة - مصر')}</span>
                            </div>
                        </div>

                        <div class="space-y-2">
                            <span class="text-[11px] font-bold text-slate-800 block">قنوات التواصل السريعة:</span>
                            
                            <a href="${esc(window.App.Security.safeUrl(`https://wa.me/${waNumber}?text=${encodeURIComponent(`مرحباً مكتبة المتفوقين، أنا العميل (${this.session?.client?.name || 'طالب خدمة'}) وأستفسر بخصوص التقديمات.`)}`, '#'))}"
                                target="_blank"
                                class="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2.5 px-3 rounded-lg text-xs transition flex items-center justify-center gap-2 shadow-xs">
                                <i class="fa-brands fa-whatsapp text-sm"></i>
                                <span>محادثة واتساب مباشرة مع الموظف</span>
                            </a>

                            <a href="${esc(safeTel)}"
                                class="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 px-3 rounded-lg text-xs transition flex items-center justify-center gap-2 border border-slate-200">
                                <i class="fa-solid fa-phone text-xs"></i>
                                <span>اتصال هاتفي (${esc(libraryPhone)})</span>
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
