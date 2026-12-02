/**
 * cv.js - موديول طلبات السيرة الذاتية (CV Orders & Quick Execution)
 * المرحلة 4 - تغطية المتطلبات: FR-3.1, FR-3.2, FR-3.3 وحالة الاستخدام UC-07
 * ستايل برودكت نظيف ومريح للعين (Human Product Design)
 */

(function () {
    window.App = window.App || {};
    const esc = value => window.App.Security.escapeHtml(value);
    const safeId = value => window.App.Security.safeIdentifier(value);

    const CV = {
        selectedFilter: 'all', // 'all', 'review', 'in_progress', 'ready', 'delivered'
        searchQuery: '',
        activeCvModalId: null,

        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                if (window.App.router && window.App.router.currentView === 'cv') {
                    this.render();
                    if (this.activeCvModalId) {
                        this.renderExecutionModalContent(this.activeCvModalId);
                        const modal = document.getElementById('cvExecutionModal');
                        if (modal) {
                            modal.classList.remove('hidden');
                            modal.classList.add('flex');
                        }
                    }
                }
            });
        },

        // فتح نافذة إنشاء طلب CV جديد يدوي داخل المكتبة
        showNewCvModal: function () {
            const modal = document.getElementById('newCvModal');
            if (modal) {
                ['newCvClientId', 'newCvClientSearch', 'newCvClientName', 'newCvPhone'].forEach(id => {
                    const field = document.getElementById(id);
                    if (field) field.value = '';
                });
                const results = document.getElementById('newCvClientResults');
                if (results) {
                    results.innerHTML = '';
                    results.classList.add('hidden');
                }
                const settings = window.App.Store.get('settings') || {};
                const priceInput = document.getElementById('newCvTotalPrice');
                const depositInput = document.getElementById('newCvDeposit');
                if (priceInput) priceInput.value = settings.cvPrice || 80;
                if (depositInput) depositInput.value = (settings.cvPrice || 80) * ((settings.cvDepositPercent || 50) / 100);
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        onNewCvClientSearch: function (query) {
            const results = document.getElementById('newCvClientResults');
            if (!results) return;
            const clients = window.App.Store.get('clients') || [];
            const matches = window.App.Search.filterAndSort(clients, query, client => [
                client.name, client.phone, client.email, client.nationalId
            ]).slice(0, 8);

            results.innerHTML = matches.map(client => `
                <button type="button" onclick="window.App.CV.selectExistingClientForNewCv('${esc(safeId(client.id))}')"
                    class="w-full text-right p-2 border-b border-slate-100 last:border-b-0 hover:bg-blue-50 transition">
                    <span class="block font-semibold text-slate-800">${esc(client.name)}</span>
                    <span class="block text-[10px] text-slate-500">${esc(client.phone || 'بدون تليفون')} ${client.email ? `• ${esc(client.email)}` : ''}</span>
                </button>
            `).join('');
            results.classList.toggle('hidden', matches.length === 0 || !String(query || '').trim());
        },

        selectExistingClientForNewCv: function (clientId) {
            const client = (window.App.Store.get('clients') || []).find(item => safeId(item.id) === safeId(clientId));
            if (!client) return;
            const clientIdField = document.getElementById('newCvClientId');
            const nameField = document.getElementById('newCvClientName');
            const phoneField = document.getElementById('newCvPhone');
            if (clientIdField) clientIdField.value = client.id;
            if (nameField) nameField.value = client.name || '';
            if (phoneField) phoneField.value = client.phone || '';
            document.getElementById('newCvClientResults')?.classList.add('hidden');
            window.App.showToast('تم اختيار ملف العميل المسجل', 'success');
        },

        clearNewCvClientSelection: function () {
            const clientId = document.getElementById('newCvClientId');
            if (clientId) clientId.value = '';
        },

        closeNewCvModal: function () {
            const modal = document.getElementById('newCvModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        // حفظ طلب CV جديد
        handleCreateCv: function (e) {
            e.preventDefault();
            const clientName = document.getElementById('newCvClientName').value.trim();
            const phone = document.getElementById('newCvPhone').value.trim();
            const lang = document.getElementById('newCvLang').value;
            const title = document.getElementById('newCvTitle').value.trim();
            const education = document.getElementById('newCvEducation').value.trim();
            const experience = document.getElementById('newCvExperience').value.trim();
            const skills = document.getElementById('newCvSkills').value.trim();
            const totalPrice = parseFloat(document.getElementById('newCvTotalPrice').value) || 80;
            const deposit = parseFloat(document.getElementById('newCvDeposit').value) || 0;
            const paymentMethod = document.querySelector('input[name="newCvPaymentMethod"]:checked')?.value || 'كاش';

            if (!clientName || !phone) {
                window.App.showToast('اسم العميل ورقم التليفون مطلوبان', 'error');
                return;
            }

            try {
                const order = window.App.Store.createCvOrder({
                    clientName,
                    phone,
                    clientId: document.getElementById('newCvClientId')?.value || null,
                    lang,
                    totalPrice,
                    depositPaid: deposit,
                    paymentMethod,
                    status: deposit > 0 ? 'جاري التنفيذ' : 'قيد المراجعة',
                    data: {
                        title: title || 'لم يحدد',
                        education: education || 'لم يحدد',
                        experience: experience || 'لا توجد خبرات سابقة',
                        skills: skills || 'مهارات عامة',
                        courses: 'لم تسجل كورسات'
                    }
                });

                // إذا كان هناك عربون مسدد ووردية مفتوحة، نسجله في حسابات الوردية
                const shift = window.App.Store.get('currentShift');
                if (shift && shift.status === 'open' && deposit > 0) {
                    if (paymentMethod === 'كاش') {
                        shift.applicationsCash = (shift.applicationsCash || 0) + deposit;
                        shift.expectedCash = (shift.expectedCash || 0) + deposit;
                        window.App.Store.recordShiftMovement({
                            type: 'cv_deposit_collected',
                            label: `تحصيل عربون CV - ${order.clientName}`,
                            method: paymentMethod,
                            cashDelta: deposit,
                            refId: order.id
                        });
                    } else if (paymentMethod === 'فودافون كاش' || paymentMethod === 'إنستا باي') {
                        shift.walletsTotal = (shift.walletsTotal || 0) + deposit;
                        window.App.Store.recordShiftMovement({
                            type: 'cv_deposit_collected',
                            label: `تحصيل عربون CV - ${order.clientName}`,
                            method: paymentMethod,
                            walletDelta: deposit,
                            refId: order.id
                        });
                    }
                    window.App.Store.save();
                }

                this.closeNewCvModal();
                window.App.showToast(`تم إنشاء طلب الـ CV #${order.id} للعميل ${clientName} بنجاح`, 'success');
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // بدء تنفيذ طلب السيرة الذي سيُدفع نقداً عند الحضور
        startCashOrder: function (orderId) {
            const order = (window.App.Store.get('cvOrders') || []).find(item => item.id === orderId);
            if (!order || !['بانتظار الحضور للدفع بالمكتبة', 'بانتظار الدفع'].includes(order.status)) return;
            try {
                window.App.Store.updateCvStatus(orderId, 'جاري التنفيذ');
                window.App.showToast('تم بدء تنفيذ طلب الـ CV، ويُحصّل المتبقي عند الاستلام', 'success');
                this.render();
                if (this.activeCvModalId) this.renderExecutionModalContent(this.activeCvModalId);
            } catch (error) {
                window.App.showToast(error.message || 'تعذر بدء تنفيذ طلب الـ CV', 'error');
            }
        },

        // تأكيد استلام تحويل العربون (FR-3.2, UC-07)
        confirmPayment: function (orderId) {
            try {
                const order = window.App.Store.confirmCvPayment(orderId);
                window.App.showToast(`تم تأكيد دفع طلب الـ CV #${order.id} وتحويله لقائمة التنفيذ`, 'success');
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        // فتح شاشة التنفيذ السريع للموظف (Quick Execution Mode - FR-3.3)
        showExecutionModal: function (orderId) {
            this.activeCvModalId = orderId;
            const modal = document.getElementById('cvExecutionModal');
            if (modal) {
                this.renderExecutionModalContent(orderId);
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeExecutionModal: function () {
            this.activeCvModalId = null;
            const modal = document.getElementById('cvExecutionModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        copyOrderField: function (orderId, fieldKey) {
            const order = (window.App.Store.get('cvOrders') || []).find(item => item.id === orderId);
            if (!order) return;
            const values = {
                clientName: order.clientName,
                title: order.data?.title,
                education: order.data?.education,
                experience: order.data?.experience,
                courses: order.data?.courses,
                skills: order.data?.skills,
                phone: order.phone
            };
            if (!Object.prototype.hasOwnProperty.call(values, fieldKey)) return;
            navigator.clipboard.writeText(String(values[fieldKey] || '')).then(() => {
                window.App.showToast('تم نسخ الحقل', 'success');
            }).catch(() => window.App.showToast('تعذر نسخ الحقل إلى الحافظة', 'error'));
        },

        // رسم محتوى نافذة التنفيذ السريع للموظف
        renderExecutionModalContent: function (orderId) {
            const container = document.getElementById('cvExecutionModalBody');
            if (!container) return;

            const orders = window.App.Store.get('cvOrders') || [];
            const order = orders.find(o => o.id === orderId);
            if (!order) {
                container.innerHTML = '<div class="p-6 text-center text-slate-400">الطلب غير موجود</div>';
                return;
            }

            const cleanPhone = (order.phone || '').replace(/[^0-9]/g, '');
            const waNumber = cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone;
            const waLink = window.App.Security.safeUrl(waNumber ? `https://wa.me/${waNumber}?text=${encodeURIComponent(`مرحباً أستاذ ${order.clientName}، بخصوص السيرة الذاتية (CV) بمكتبة المتفوقين:\nالـ CV جاهز للاستلام بالمكتبة. نتشرف بزيارتك!`)}` : '#', '#');

            container.innerHTML = `
                <!-- شريط رأس طلب التنفيذ -->
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-200">
                    <div>
                        <div class="flex items-center gap-2 mb-1">
                            <span class="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">#${esc(order.id)}</span>
                            <span class="font-bold text-slate-900 text-sm">${esc(order.clientName)}</span>
                            <span class="text-[10px] px-2 py-0.5 rounded font-mono font-bold ${order.lang === 'en' ? 'bg-blue-50 text-blue-800 border border-blue-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'}">
                                ${order.lang === 'en' ? 'English CV' : 'عربي CV'}
                            </span>
                        </div>
                        <div class="text-xs text-slate-500 font-mono">
                            تاريخ الطلب: ${esc(order.createdAt)} • التليفون: ${esc(order.phone)}
                        </div>
                    </div>

                    <!-- أزرار الحالة السريعة -->
                    <div class="flex flex-wrap items-center gap-2">
                        ${['بانتظار الحضور للدفع بالمكتبة', 'بانتظار الدفع'].includes(order.status) ? `
                            <button onclick="window.App.CV.startCashOrder('${safeId(order.id)}')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                بدء التنفيذ (دفع بالمكتبة)
                            </button>
                        ` : ''}
                        ${order.status === 'قيد المراجعة' ? `
                            <button onclick="window.App.CV.confirmPayment('${safeId(order.id)}')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                تأكيد استلام العربون وبدء العمل
                            </button>
                        ` : ''}

                        ${order.status === 'جاري التنفيذ' ? `
                            <button onclick="window.App.CV.markAsReady('${safeId(order.id)}')" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                <i class="fa-solid fa-check ml-1"></i> تغيير إلى (جاهز للاستلام)
                            </button>
                        ` : ''}

                        ${order.status === 'جاهز للاستلام' ? `
                            <button onclick="window.App.CV.settleRemainingAndDeliver('${safeId(order.id)}')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                <i class="fa-solid fa-hand-holding-dollar ml-1"></i> ${order.remainingDebt > 0 ? `تحصيل الباقي (${esc(order.remainingDebt)} ج.م) وتسليم` : 'تسليم للعميل'}
                            </button>
                        ` : ''}
                    </div>
                </div>

                <!-- تنبيه المتبقي المالي إن وجد -->
                ${order.remainingDebt > 0 ? `
                    <div class="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex flex-wrap gap-2 items-center justify-between mb-4">
                        <div class="flex items-center gap-2">
                            <i class="fa-solid fa-triangle-exclamation text-amber-700"></i>
                            <span>تنبيه مالي: تم دفع عربون ${esc(order.depositPaid)} ج.م ومتبقي عند الاستلام: <strong class="font-mono text-sm">${esc(order.remainingDebt)} ج.م</strong></span>
                        </div>
                        <span class="text-[10px] text-amber-800">يجب تحصيل هذا المبلغ نقداً عند حضور العميل للاستلام</span>
                    </div>
                ` : `
                    <div class="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center gap-2 mb-4">
                        <i class="fa-solid fa-circle-check text-emerald-700"></i>
                        <span>الحساب خالص بالكامل (${esc(order.totalPrice)} ج.م). لا يوجد أي مبالغ مستحقة.</span>
                    </div>
                `}

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">

                    <!-- العمود الأيمن: بيانات العميل مع أزرار النسخ بضغطة واحدة (FR-3.3) -->
                    <div class="lg:col-span-8 space-y-3">
                        <div class="flex items-center justify-between pb-1 border-b border-slate-100">
                            <span class="text-xs font-bold text-slate-900">بيانات السيرة الذاتية (انسخ الحقول بضغطة واحدة):</span>
                            <span class="text-[10px] text-slate-400">مجهزة لتصميمها على Canva / Word / Illustrator</span>
                        </div>

                        <!-- الحقول مع أزرار النسخ المباشرة -->
                        ${[
                            { key: 'clientName', label: 'الاسم الكامل', val: order.clientName },
                            { key: 'title', label: 'المسمى الوظيفي المستهدف', val: order.data?.title },
                            { key: 'education', label: 'المؤهل الدراسي / التعليم', val: order.data?.education },
                            { key: 'experience', label: 'الخبرات السابقة وأماكن العمل', val: order.data?.experience },
                            { key: 'courses', label: 'الدورات والكورسات التدريبية', val: order.data?.courses },
                            { key: 'skills', label: 'المهارات واللغات', val: order.data?.skills },
                            { key: 'phone', label: 'رقم التليفون / الواتساب', val: order.phone }
                        ].map(field => `
                            <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-start justify-between gap-3 group hover:border-slate-300 transition">
                                <div class="flex-1">
                                    <span class="text-[10px] text-slate-400 block">${esc(field.label)}:</span>
                                    <div class="font-semibold text-slate-900 mt-0.5 leading-relaxed">${esc(field.val || 'غير محدد')}</div>
                                </div>
                                <button onclick="window.App.CV.copyOrderField('${safeId(order.id)}', '${field.key}')"
                                    class="text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-2 py-1 rounded text-[11px] font-medium transition flex items-center gap-1 shrink-0 mt-1 shadow-2xs">
                                    <i class="fa-regular fa-copy text-[10px]"></i>
                                    <span>نسخ</span>
                                </button>
                            </div>
                        `).join('')}
                    </div>

                    <!-- العمود الأيسر: الصورة الشخصية + إثبات التحويل + التواصل (4 أعمدة) -->
                    <div class="lg:col-span-4 space-y-4">
                        
                        <!-- الصورة الشخصية للعميل -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3 text-center">
                            <span class="text-[11px] font-bold text-slate-900 block mb-2">الصورة الشخصية المرفوعة:</span>
                            <div class="w-28 h-28 mx-auto bg-slate-100 rounded-lg overflow-hidden border border-slate-200 mb-2 flex items-center justify-center">
                                <img src="${esc(window.App.Security.safeUrl(order.avatarUrl, 'https://placehold.co/200x200/png?text=Photo'))}" alt="Avatar" class="w-full h-full object-cover">
                            </div>
                            <a href="${esc(window.App.Security.safeUrl(order.avatarUrl, 'https://placehold.co/200x200/png?text=Photo'))}" target="_blank" rel="noopener noreferrer" download="Candidate_Photo.png"
                                class="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold px-3 py-1.5 rounded border border-slate-200 transition">
                                <i class="fa-solid fa-download text-[10px]"></i>
                                <span>تنزيل الصورة للملف</span>
                            </a>
                        </div>

                        <!-- إثبات التحويل الإلكتروني -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3 text-center">
                            <span class="text-[11px] font-bold text-slate-900 block mb-1">إيصال تحويل العربون:</span>
                            <span class="text-[10px] text-slate-500 font-mono block mb-2">${esc(order.paymentMethod)} • ${esc(order.depositPaid)} ج.م</span>
                            <div class="h-28 mx-auto bg-slate-100 rounded-lg overflow-hidden border border-slate-200 mb-2 flex items-center justify-center">
                                <img src="${esc(window.App.Security.safeUrl(order.transactionProof, 'https://placehold.co/300x500/png?text=Receipt'))}" alt="Receipt" class="h-full object-contain">
                            </div>
                            <a href="${esc(window.App.Security.safeUrl(order.transactionProof, 'https://placehold.co/300x500/png?text=Receipt'))}" target="_blank" rel="noopener noreferrer"
                                class="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 text-[11px] underline">
                                <i class="fa-solid fa-up-right-from-square text-[10px]"></i>
                                <span>معاينة الإيصال بالحجم الكامل</span>
                            </a>
                        </div>

                        <!-- زر واتساب وتحديث العميل -->
                        <div class="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                            <span class="text-[11px] font-bold text-slate-900 block">التواصل السريع مع العميل:</span>
                            <a href="${esc(waLink)}" target="_blank" rel="noopener noreferrer"
                                class="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2 px-3 rounded text-xs transition flex items-center justify-center gap-2">
                                <i class="fa-brands fa-whatsapp text-sm"></i>
                                <span>إرسال إشعار الجاهزية واتساب</span>
                            </a>
                            ${order.phone ? `
                                <a href="tel:${(order.phone || '').replace(/[^0-9+]/g, '')}" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-1.5 px-3 rounded text-xs transition flex items-center justify-center gap-1.5 border border-slate-200">
                                    <i class="fa-solid fa-phone text-xs"></i>
                                    <span>اتصال هاتفي</span>
                                </a>
                            ` : ''}
                        </div>

                    </div>

                </div>
            `;
        },

        markAsReady: function (orderId) {
            window.App.Store.updateCvStatus(orderId, 'جاهز للاستلام');
            window.App.showToast('تم تحديث حالة الـ CV إلى (جاهز للاستلام)', 'success');
            if (this.activeCvModalId) this.renderExecutionModalContent(this.activeCvModalId);
            this.render();
        },

        settleRemainingAndDeliver: function (orderId) {
            const orders = window.App.Store.get('cvOrders') || [];
            const order = orders.find(o => o.id === orderId);
            if (!order) return;

            const remaining = order.remainingDebt;
            const promptMsg = remaining > 0 
                ? `تحصيل المبلغ المتبقي وقدره ${remaining} ج.م نقداً من العميل وتسليم الـ CV؟`
                : 'تسليم الـ CV للعميل وإغلاق الطلب نهائياً؟';

            if (confirm(promptMsg)) {
                window.App.Store.settleCvRemaining(orderId);
                window.App.showToast('تم تسليم الـ CV وقيد المبلغ بالدرج بنجاح!', 'success');
                this.closeExecutionModal();
                this.render();
            }
        },

        // رسم شاشة الـ CV الرئيسية
        render: function () {
            const container = document.getElementById('view-cv');
            if (!container) return;

            const orders = window.App.Store.get('cvOrders') || [];
            const filter = this.selectedFilter;

            const cashWaitingStatuses = ['بانتظار الحضور للدفع بالمكتبة', 'بانتظار الدفع'];
            const reviewCount = orders.filter(o => o.status === 'قيد المراجعة' || cashWaitingStatuses.includes(o.status)).length;
            const inProgressCount = orders.filter(o => o.status === 'جاري التنفيذ').length;
            const readyCount = orders.filter(o => o.status === 'جاهز للاستلام').length;

            container.innerHTML = `
                <div class="space-y-4">

                    <!-- شريط الإحصائيات والإجراء -->
                    <div class="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs flex-1">
                            <div>
                                <span class="text-slate-400 block text-[11px]">إجمالي طلبات الـ CV</span>
                                <span class="text-base font-bold font-mono text-slate-900">${orders.length}</span>
                            </div>
                            <div class="sm:border-r sm:border-slate-200 sm:pr-3">
                                <span class="text-slate-400 block text-[11px]">بانتظار تأكيد الدفع</span>
                                <span class="text-base font-bold font-mono text-amber-800">${reviewCount}</span>
                            </div>
                            <div class="sm:border-r sm:border-slate-200 sm:pr-3">
                                <span class="text-slate-400 block text-[11px]">جاري التصميم</span>
                                <span class="text-base font-bold font-mono text-blue-800">${inProgressCount}</span>
                            </div>
                            <div class="sm:border-r sm:border-slate-200 sm:pr-3">
                                <span class="text-slate-400 block text-[11px]">جاهز للاستلام</span>
                                <span class="text-base font-bold font-mono text-emerald-800">${readyCount}</span>
                            </div>
                        </div>

                        <!-- زر إضافة طلب CV يدوي -->
                        <button onclick="window.App.CV.showNewCvModal()"
                            class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-2.5 px-4 rounded-lg text-xs transition flex items-center gap-2 shadow-xs">
                            <i class="fa-solid fa-plus text-xs"></i>
                            <span>إنشاء طلب CV جديد (مباشر داخل المكتبة)</span>
                        </button>
                    </div>

                    <!-- شريط الفلاتر والبحث -->
                    <div class="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div class="flex items-center gap-1 overflow-x-auto">
                            <button onclick="window.App.CV.setFilter('all')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'all' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                الكل (${orders.length})
                            </button>
                            <button onclick="window.App.CV.setFilter('review')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'review' ? 'bg-amber-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                بانتظار التأكيد (${reviewCount})
                            </button>
                            <button onclick="window.App.CV.setFilter('in_progress')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'in_progress' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                جاري التنفيذ (${inProgressCount})
                            </button>
                            <button onclick="window.App.CV.setFilter('ready')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'ready' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                جاهز للاستلام (${readyCount})
                            </button>
                            <button onclick="window.App.CV.setFilter('delivered')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded text-xs font-semibold transition ${filter === 'delivered' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                تم التسليم
                            </button>
                        </div>

                        <!-- خانة البحث مع الحفاظ على الـ Focus -->
                        <div class="relative w-full sm:w-auto sm:min-w-[220px]">
                            <span class="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 pointer-events-none">
                                <i class="fa-solid fa-magnifying-glass text-xs"></i>
                            </span>
                            <input type="text" id="cvSearchInput" placeholder="بحث بالاسم، الإيميل، التليفون، أو المسمى الوظيفي..."
                                value="${esc(this.searchQuery)}"
                                oninput="window.App.CV.onSearchInput(this.value)"
                                class="w-full pr-8 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs focus:bg-white focus:outline-none focus:border-[#1E40AF] transition">
                        </div>
                    </div>

                    <!-- حاوية قائمة بطاقات طلبات الـ CV المنفصلة -->
                    <div id="cvListContainer" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>

                    <!-- نافذة شاشة التنفيذ السريع للموظف (Modal) -->
                    <div id="cvExecutionModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-4xl w-full p-5 sm:p-6 border border-slate-200 shadow-xl my-6 max-h-[90vh] overflow-y-auto">
                            <div class="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
                                <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
                                    <i class="fa-solid fa-bolt text-slate-600"></i>
                                    <span>شاشة التنفيذ السريع للـ CV (نسخ البيانات بضغطة واحدة - FR-3.3)</span>
                                </h3>
                                <button onclick="window.App.CV.closeExecutionModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <div id="cvExecutionModalBody"></div>
                        </div>
                    </div>

                    <!-- نافذة إنشاء طلب CV جديد يدوي (Modal) -->
                    <div id="newCvModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-lg w-full p-4 sm:p-5 border border-slate-200 shadow-xl max-h-[90vh] overflow-y-auto">
                            <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                                <h3 class="text-sm font-bold text-slate-900">إنشاء طلب سيرة ذاتية (CV) جديد</h3>
                                <button onclick="window.App.CV.closeNewCvModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>

                            <form onsubmit="window.App.CV.handleCreateCv(event)" class="space-y-3 text-xs">
                                <input type="hidden" id="newCvClientId">
                                <div class="relative">
                                    <label for="newCvClientSearch" class="block font-semibold text-slate-600 mb-1">اختيار عميل مسجّل سابقاً (بحث بالاسم أو التليفون)</label>
                                    <input type="search" id="newCvClientSearch" oninput="window.App.CV.onNewCvClientSearch(this.value)" autocomplete="off" placeholder="اكتب اسم العميل أو رقم التليفون..."
                                        class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs focus:outline-none focus:border-blue-700">
                                    <div id="newCvClientResults" class="hidden absolute inset-x-0 top-full z-20 mt-1 max-h-36 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg"></div>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">اسم العميل *</label>
                                        <input type="text" id="newCvClientName" oninput="window.App.CV.clearNewCvClientSelection()" placeholder="مثال: طارق حسام الدين" required
                                            class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-slate-800">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">رقم التليفون *</label>
                                        <input type="tel" id="newCvPhone" oninput="window.App.CV.clearNewCvClientSelection()" placeholder="012XXXXXXXX" required
                                            class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-slate-800">
                                    </div>
                                </div>

                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">لغة الـ CV</label>
                                        <select id="newCvLang" class="w-full p-1.5 bg-white border border-slate-300 rounded text-xs">
                                            <option value="en">English (إنجليزي)</option>
                                            <option value="ar">العربية</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">المسمى الوظيفي المستهدف</label>
                                        <input type="text" id="newCvTitle" placeholder="مثال: محاسب مالي / مهندس برمجيات"
                                            class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                    </div>
                                </div>

                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">المؤهل الدراسي والجامعة</label>
                                    <input type="text" id="newCvEducation" placeholder="بكالوريوس تجارة - جامعة القاهرة 2025"
                                        class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                </div>

                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">الخبرات العملية السابقة</label>
                                    <textarea id="newCvExperience" rows="2" placeholder="الشركات والوظائف السابقة..."
                                        class="w-full p-2 bg-white border border-slate-300 rounded text-xs"></textarea>
                                </div>

                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">المهارات واللغات</label>
                                    <input type="text" id="newCvSkills" placeholder="إكسيل، لغة إنجليزية ممتازة، تواصل فعال..."
                                        class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                </div>

                                <!-- الحساب المالي -->
                                <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <div>
                                            <label class="block text-slate-500 text-[10px] mb-0.5">إجمالي السعر (ج.م)</label>
                                            <input type="number" id="newCvTotalPrice" value="80" class="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                        </div>
                                        <div>
                                            <label class="block text-slate-500 text-[10px] mb-0.5">العربون المدفوع الآن (ج.م)</label>
                                            <input type="number" id="newCvDeposit" value="40" class="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-3 pt-1 text-[11px]">
                                        <label class="flex items-center gap-1 cursor-pointer">
                                            <input type="radio" name="newCvPaymentMethod" value="كاش" checked class="text-slate-900">
                                            <span>كاش بالدرج</span>
                                        </label>
                                        <label class="flex items-center gap-1 cursor-pointer">
                                            <input type="radio" name="newCvPaymentMethod" value="فودافون كاش" class="text-slate-900">
                                            <span>فودافون كاش</span>
                                        </label>
                                        <label class="flex items-center gap-1 cursor-pointer">
                                            <input type="radio" name="newCvPaymentMethod" value="إنستا باي" class="text-slate-900">
                                            <span>إنستا باي</span>
                                        </label>
                                    </div>
                                </div>

                                <div class="flex items-center gap-2 pt-2">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 px-4 rounded-lg text-xs transition">
                                        تأكيد وإنشاء الطلب
                                    </button>
                                    <button type="button" onclick="window.App.CV.closeNewCvModal()" class="px-3 py-2 border border-slate-300 rounded text-xs text-slate-600">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- صندوق ملاحظات حالات الاستخدام (UC-07) -->
                    <div class="mt-8 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                        <div class="font-bold text-slate-900 mb-1 flex items-center gap-2">
                            <i class="fa-solid fa-clipboard-check text-slate-600"></i>
                            <span>مرجع اختبار حالة الاستخدام (UC-07: إدارة طلبات الـ CV والتنفيذ السريع):</span>
                        </div>
                        <ul class="list-disc list-inside space-y-1 text-slate-600 text-[11px] mr-2">
                            <li><strong>بوابة تأكيد الدفع (FR-3.2):</strong> الطلبات الجديدة تنزل بحالة "قيد المراجعة" ويتحقق الموظف من سكرين شوت التحويل ثم يضغط "تأكيد التحويل" لتتحول لجاري التنفيذ.</li>
                            <li><strong>شاشة التنفيذ السريع للموظف (FR-3.3):</strong> اضغط على "شاشة التنفيذ والنسخ"، ستجد كل حقل (المؤهل، الخبرات، المهارات) بجانبه زر نسخ مباشر، لتلصق البيانات على أداة التصميم المفضلة لديك بسرعة فائقة.</li>
                            <li><strong>تنبيه وتحصيل المتبقي:</strong> عند تحويل الحالة إلى "جاهز للاستلام"، يظهر تنبيه واضح بالمبلغ المتبقي على العميل مع زر لتحصيله وقيده بنقدية الدرج وإغلاق الطلب نهائياً.</li>
                        </ul>
                    </div>

                </div>
            `;

            this.renderList();
            if (this.activeCvModalId) {
                this.renderExecutionModalContent(this.activeCvModalId);
                const modal = document.getElementById('cvExecutionModal');
                if (modal) {
                    modal.classList.remove('hidden');
                    modal.classList.add('flex');
                }
            }
        },

        // البحث الفوري مع تحديث القائمة دون فقدان focus
        onSearchInput: function (val) {
            this.searchQuery = val;
            this.renderList();
        },

        // رسم قائمة بطاقات طلبات الـ CV فقط
        renderList: function () {
            const container = document.getElementById('cvListContainer');
            if (!container) return;

            const orders = window.App.Store.get('cvOrders') || [];
            const q = this.searchQuery || '';
            const filter = this.selectedFilter;

            const filteredByStatus = orders.filter(o => {
                if (filter === 'review' && o.status !== 'قيد المراجعة' && !['بانتظار الحضور للدفع بالمكتبة', 'بانتظار الدفع'].includes(o.status)) return false;
                if (filter === 'in_progress' && o.status !== 'جاري التنفيذ') return false;
                if (filter === 'ready' && o.status !== 'جاهز للاستلام') return false;
                if (filter === 'delivered' && o.status !== 'تم التسليم') return false;
                return true;
            });
            const filtered = window.App.Search.filterAndSort(
                filteredByStatus,
                q,
                o => [o.id, o.clientName, o.phone, o.email, o.data?.title, o.data?.education, o.data?.skills, o.status]
            );

            if (filtered.length === 0) {
                container.innerHTML = `
                    <div class="col-span-full bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400 text-xs">
                        <i class="fa-solid fa-file-lines text-slate-300 text-3xl mb-2 block"></i>
                        لا توجد طلبات سيرة ذاتية مطابقة للفلتر أو البحث.
                    </div>
                `;
                return;
            }

            container.innerHTML = filtered.map(order => {
                const isCashWaiting = ['بانتظار الحضور للدفع بالمكتبة', 'بانتظار الدفع'].includes(order.status);
                const isPending = order.status === 'قيد المراجعة' || isCashWaiting;
                const isReady = order.status === 'جاهز للاستلام';
                const isDelivered = order.status === 'تم التسليم';

                return `
                    <div class="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 transition text-xs space-y-3 flex flex-col justify-between">
                        <div>
                            <div class="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                                <div class="flex items-center gap-2">
                                    <span class="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">#${esc(order.id)}</span>
                                    <h3 class="font-bold text-slate-900 text-sm truncate max-w-[160px]">${esc(order.clientName)}</h3>
                                    <span class="text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${order.lang === 'en' ? 'bg-blue-50 text-blue-800 border border-blue-200' : 'bg-slate-100 text-slate-700'}">
                                        ${order.lang === 'en' ? 'EN' : 'عربي'}
                                    </span>
                                </div>
                                <span class="text-[11px] px-2 py-0.5 rounded font-semibold border ${
                                    isDelivered ? 'bg-slate-100 text-slate-600 border-slate-200' :
                                    isReady ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                                    isPending ? 'bg-amber-50 text-amber-800 border-amber-200' :
                                    'bg-blue-50 text-blue-800 border-blue-200'
                                }">
                                    ${esc(order.status)}
                                </span>
                            </div>

                            <div class="space-y-1 text-slate-600">
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-400 text-[11px]">المسمى المستهدف:</span>
                                    <span class="font-semibold text-slate-800 truncate max-w-[180px]">${esc(order.data?.title || 'غير محدد')}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-400 text-[11px]">التليفون:</span>
                                    <span class="font-mono text-slate-800">${esc(order.phone)}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-400 text-[11px]">المبلغ والمدفوع:</span>
                                    <span class="font-mono font-bold text-slate-900">
                                        إجمالي: ${esc(order.totalPrice)} ج.م (عربون: ${esc(order.depositPaid)} ج.م)
                                    </span>
                                </div>
                                ${order.remainingDebt > 0 ? `
                                    <div class="flex items-center justify-between text-amber-800 font-bold bg-amber-50 p-1.5 rounded">
                                        <span>متبقي عند الاستلام:</span>
                                        <span class="font-mono">${esc(order.remainingDebt)} ج.م</span>
                                    </div>
                                ` : ''}
                            </div>
                        </div>

                        <!-- أزرار الإجراءات -->
                        <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                            <button onclick="window.App.CV.showExecutionModal('${safeId(order.id)}')"
                                class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition flex items-center gap-1.5">
                                <i class="fa-solid fa-copy text-[11px]"></i>
                                <span>شاشة التنفيذ والنسخ</span>
                            </button>

                            ${isCashWaiting ? `
                                <button onclick="window.App.CV.startCashOrder('${safeId(order.id)}')"
                                    class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                    بدء التنفيذ (دفع بالمكتبة)
                                </button>
                            ` : isPending ? `
                                <button onclick="window.App.CV.confirmPayment('${safeId(order.id)}')"
                                    class="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold py-1.5 px-3 rounded text-xs transition flex items-center gap-1">
                                    <i class="fa-solid fa-check text-xs"></i>
                                    <span>تأكيد التحويل</span>
                                </button>
                            ` : isReady && order.remainingDebt > 0 ? `
                                <button onclick="window.App.CV.settleRemainingAndDeliver('${safeId(order.id)}')"
                                    class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                    تحصيل الباقي وتسليم
                                </button>
                            ` : isReady ? `
                                <button onclick="window.App.CV.settleRemainingAndDeliver('${safeId(order.id)}')"
                                    class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-xs transition">
                                    تسليم للعميل
                                </button>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        },

        setFilter: function (filter) {
            const validFilters = ['all', 'review', 'in_progress', 'ready', 'delivered'];
            if (validFilters.indexOf(filter) === -1) return;

            window.App.router.navigate(`#/admin/cv?filter=${encodeURIComponent(filter)}`);
        }
    };

    window.App.CV = CV;
})();
