/**
 * admin.js - لوحة تحكم صاحب المكتبة والأدمن
 * المرحلة 5 - تغطية المتطلبات: FR-2.1, FR-6.1, FR-6.2, FR-6.3 وحالة الاستخدام UC-10
 * ستايل برودكت نظيف ومريح للعين (Human Product Design)
 */

(function () {
    window.App = window.App || {};
    const esc = value => window.App.Security.escapeHtml(value);
    const safeId = value => window.App.Security.safeIdentifier(value);

    const Admin = {
        activeTab: 'overview', // 'overview', 'competitions', 'inventory', 'debt', 'audit', 'settings'
        editingCompId: null,
        editingProdId: null,

        init: function () {
            this.bindEvents();
        },

        bindEvents: function () {
            window.App.Store.subscribe(() => {
                if (window.App.router && window.App.router.currentView === 'admin') {
                    this.render();
                }
            });
        },

        setTab: function (tab) {
            const validTabs = ['overview', 'competitions', 'inventory', 'debt', 'audit', 'settings'];
            if (validTabs.indexOf(tab) === -1) return;

            window.App.router.navigate(`#/admin/dashboard/${tab}`);
        },

        // ==================== منشئ المسابقات (FR-2.1, UC-10) ====================
        showNewCompModal: function () {
            this.editingCompId = null;
            const modal = document.getElementById('compBuilderModal');
            if (modal) {
                document.getElementById('compModalTitle').textContent = 'إضافة مسابقة جديدة';
                document.getElementById('compNameInput').value = '';
                document.getElementById('compCategoryInput').value = 'وزارة الداخلية';
                
                // مرحلتين افتراضيتين
                this.renderStagesBuilderInputs([
                    { id: 1, name: 'سحب الملف وتسجيل الحساب المبدئي', price: 150, papers: 'صورة البطاقة الشخصية، شهادة ميلاد مميكنة' },
                    { id: 2, name: 'تقديم الأوراق الأساسية وتوريد الرسوم', price: 300, papers: 'أصل شهادة الميلاد، فيش جنائي موجه، بيان درجات' }
                ]);

                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        editComp: function (compId) {
            this.editingCompId = compId;
            const comps = window.App.Store.get('competitions') || [];
            const comp = comps.find(c => c.id === compId);
            if (!comp) return;

            const modal = document.getElementById('compBuilderModal');
            if (modal) {
                document.getElementById('compModalTitle').textContent = 'تعديل مسابقة: ' + comp.title;
                document.getElementById('compNameInput').value = comp.title;
                document.getElementById('compCategoryInput').value = comp.category;

                const stagesFormatted = (comp.stages || []).map(s => ({
                    id: s.id,
                    name: s.name,
                    price: s.price,
                    papers: Array.isArray(s.papers) ? s.papers.join('، ') : s.papers
                }));

                this.renderStagesBuilderInputs(stagesFormatted);
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeCompModal: function () {
            const modal = document.getElementById('compBuilderModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        renderStagesBuilderInputs: function (stages) {
            const container = document.getElementById('compStagesListContainer');
            if (!container) return;

            container.innerHTML = stages.map((st, idx) => `
                <div class="stage-builder-row p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-bold text-slate-800">المرحلة رقم ${idx + 1}</span>
                        ${stages.length > 1 ? `
                            <button type="button" onclick="this.closest('.stage-builder-row').remove(); window.App.Admin.reindexStages();" class="text-slate-400 hover:text-red-700 text-xs">
                                <i class="fa-solid fa-trash-can"></i> حذف المرحلة
                            </button>
                        ` : ''}
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div class="sm:col-span-2">
                            <label class="block text-[10px] text-slate-500 mb-0.5">اسم المرحلة *</label>
                            <input type="text" value="${esc(st.name)}" required class="stage-name-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                        </div>
                        <div>
                            <label class="block text-[10px] text-slate-500 mb-0.5">التكلفة (ج.م) *</label>
                            <input type="number" value="${esc(st.price)}" min="0" required class="stage-price-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                        </div>
                    </div>
                    <div>
                        <label class="block text-[10px] text-slate-500 mb-0.5">الأوراق المطلوبة (افصل بينها بفاصلة)</label>
                        <input type="text" value="${esc(Array.isArray(st.papers) ? st.papers.join('، ') : st.papers || '')}" placeholder="مثال: صورة البطاقة، شهادة الميلاد، فيش جنائي" class="stage-papers-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                    </div>
                </div>
            `).join('');
        },

        addStageRow: function () {
            const container = document.getElementById('compStagesListContainer');
            if (!container) return;
            const currentRows = container.querySelectorAll('.stage-builder-row').length;

            const div = document.createElement('div');
            div.className = 'stage-builder-row p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs';
            div.innerHTML = `
                <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-800">المرحلة رقم ${currentRows + 1}</span>
                    <button type="button" onclick="this.closest('.stage-builder-row').remove(); window.App.Admin.reindexStages();" class="text-slate-400 hover:text-red-700 text-xs">
                        <i class="fa-solid fa-trash-can"></i> حذف المرحلة
                    </button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div class="sm:col-span-2">
                        <label class="block text-[10px] text-slate-500 mb-0.5">اسم المرحلة *</label>
                        <input type="text" placeholder="اسم المرحلة..." required class="stage-name-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                    </div>
                    <div>
                        <label class="block text-[10px] text-slate-500 mb-0.5">التكلفة (ج.م) *</label>
                        <input type="number" value="100" min="0" required class="stage-price-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                    </div>
                </div>
                <div>
                    <label class="block text-[10px] text-slate-500 mb-0.5">الأوراق المطلوبة (افصل بينها بفاصلة)</label>
                    <input type="text" placeholder="مثال: أصل شهادة المؤهل، القيد العائلي" class="stage-papers-input w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                </div>
            `;
            container.appendChild(div);
        },

        reindexStages: function () {
            const rows = document.querySelectorAll('.stage-builder-row');
            rows.forEach((r, idx) => {
                const title = r.querySelector('span.font-bold');
                if (title) title.textContent = `المرحلة رقم ${idx + 1}`;
            });
        },

        handleSaveCompetition: function (e) {
            e.preventDefault();
            const title = document.getElementById('compNameInput').value.trim();
            const category = document.getElementById('compCategoryInput').value.trim();

            const rows = document.querySelectorAll('.stage-builder-row');
            const stages = [];
            rows.forEach((r, idx) => {
                const name = r.querySelector('.stage-name-input').value.trim();
                const price = parseFloat(r.querySelector('.stage-price-input').value) || 0;
                const papersRaw = r.querySelector('.stage-papers-input').value.trim();
                const papers = papersRaw ? papersRaw.split(/[,،]/).map(p => p.trim()).filter(Boolean) : [];
                if (name) {
                    stages.push({
                        id: idx + 1,
                        name: name,
                        price: price,
                        papers: papers
                    });
                }
            });

            if (!title || stages.length === 0) {
                window.App.showToast('اسم المسابقة ومرحلة واحدة على الأقل مطلوبان', 'error');
                return;
            }

            try {
                if (this.editingCompId) {
                    window.App.Store.updateCompetition(this.editingCompId, { title, category, stages });
                    window.App.showToast('تم تحديث المسابقة بنجاح', 'success');
                } else {
                    window.App.Store.createCompetition({ title, category, stages });
                    window.App.showToast('تم إنشاء المسابقة وأصبحت متاحة فورياً لكافة الشاشات', 'success');
                }
                this.closeCompModal();
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        toggleCompActive: function (compId, currentStatus) {
            window.App.Store.updateCompetition(compId, { active: !currentStatus });
            window.App.showToast(`تم ${!currentStatus ? 'تفعيل' : 'إيقاف'} المسابقة بنجاح`, 'info');
            this.render();
        },

        deleteComp: function (compId) {
            if (confirm('هل أنت متأكد من حذف هذه المسابقة؟')) {
                window.App.Store.deleteCompetition(compId);
                window.App.showToast('تم حذف المسابقة بنجاح', 'info');
                this.render();
            }
        },

        // ==================== إدارة المخزن (FR-6.1) ====================
        showNewProductModal: function () {
            this.editingProdId = null;
            const modal = document.getElementById('productModal');
            if (modal) {
                document.getElementById('prodModalTitle').textContent = 'إضافة صنف جديد للمخزن';
                document.getElementById('prodNameInput').value = '';
                document.getElementById('prodCodeInput').value = '';
                document.getElementById('prodBarcodeInput').value = '';
                document.getElementById('prodBuyPriceInput').value = '5';
                document.getElementById('prodSellPriceInput').value = '10';
                document.getElementById('prodStockInput').value = '50';
                document.getElementById('prodMinStockInput').value = '15';
                document.getElementById('prodCategoryInput').value = 'stationery';
                document.getElementById('prodIsServiceInput').checked = false;
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        editProduct: function (pId) {
            this.editingProdId = pId;
            const prods = window.App.Store.get('products') || [];
            const p = prods.find(item => item.id === pId);
            if (!p) return;

            const modal = document.getElementById('productModal');
            if (modal) {
                document.getElementById('prodModalTitle').textContent = 'تعديل بيانات الصنف: ' + p.name;
                document.getElementById('prodNameInput').value = p.name;
                document.getElementById('prodCodeInput').value = p.code || '';
                document.getElementById('prodBarcodeInput').value = p.barcode || '';
                document.getElementById('prodBuyPriceInput').value = p.buyPrice || 0;
                document.getElementById('prodSellPriceInput').value = p.sellPrice || 0;
                document.getElementById('prodStockInput').value = p.stock || 0;
                document.getElementById('prodMinStockInput').value = p.minStock || 10;
                document.getElementById('prodCategoryInput').value = p.category || 'stationery';
                document.getElementById('prodIsServiceInput').checked = !!p.isService;
                modal.classList.remove('hidden');
                modal.classList.add('flex');
            }
        },

        closeProductModal: function () {
            const modal = document.getElementById('productModal');
            if (modal) {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
            }
        },

        handleSaveProduct: function (e) {
            e.preventDefault();
            const name = document.getElementById('prodNameInput').value.trim();
            const code = document.getElementById('prodCodeInput').value.trim();
            const barcode = document.getElementById('prodBarcodeInput').value.trim();
            const buyPrice = parseFloat(document.getElementById('prodBuyPriceInput').value) || 0;
            const sellPrice = parseFloat(document.getElementById('prodSellPriceInput').value) || 0;
            const stock = parseInt(document.getElementById('prodStockInput').value) || 0;
            const minStock = parseInt(document.getElementById('prodMinStockInput').value) || 10;
            const category = document.getElementById('prodCategoryInput').value;
            const isService = document.getElementById('prodIsServiceInput').checked;

            if (!name) {
                window.App.showToast('اسم الصنف مطلوب', 'error');
                return;
            }

            try {
                if (this.editingProdId) {
                    window.App.Store.updateProduct(this.editingProdId, { name, code, barcode, buyPrice, sellPrice, stock, minStock, isService });
                    window.App.showToast('تم تحديث الصنف بالمخزن بنجاح', 'success');
                } else {
                    window.App.Store.createProduct({ name, code, barcode, buyPrice, sellPrice, stock, minStock, category, isService });
                    window.App.showToast('تمت إضافة الصنف للمخزن', 'success');
                }
                this.closeProductModal();
                this.render();
            } catch (err) {
                window.App.showToast(err.message, 'error');
            }
        },

        deleteProduct: function (pId) {
            if (confirm('هل أنت متأكد من حذف هذا الصنف من المخزن؟')) {
                window.App.Store.deleteProduct(pId);
                window.App.showToast('تم حذف الصنف من المخزن', 'info');
                this.render();
            }
        },

        // ==================== الإعدادات وتفريغ المرفقات (FR-6.2) ====================
        handleSaveSettings: function (e) {
            e.preventDefault();
            const cvPrice = parseFloat(document.getElementById('settingCvPrice').value) || 80;
            const cvDepositPercent = parseFloat(document.getElementById('settingCvDeposit').value) || 50;
            const vodafoneCashNumber = document.getElementById('settingVodafoneCash').value.trim();
            const instaPayAddress = document.getElementById('settingInstaPay').value.trim();
            const retentionDays = parseInt(document.getElementById('settingRetentionDays').value) || 30;

            window.App.Store.updateSettings({
                cvPrice,
                cvDepositPercent,
                vodafoneCashNumber,
                instaPayAddress,
                retentionDays
            });

            window.App.showToast('تم حفظ وتحديث الإعدادات العامة للمكتبة بنجاح', 'success');
            this.render();
        },

        purgeAttachments: function () {
            if (confirm('تطهير ومسح كافة المرفقات والملفات الخاصة بالطلبات المكتملة لتوفير المساحة وضمان الخصوصية؟')) {
                const count = window.App.Store.purgeOldAttachments();
                window.App.showToast(`تم حذف وتطهير ${count} مرفق قديم بنجاح`, 'info');
                this.render();
            }
        },

        // ==================== رسم اللوحة الرئيسية (Render) ====================
        render: function () {
            const container = document.getElementById('view-admin');
            if (!container) return;

            const currentUser = window.App.Store.get('currentUser');

            // التحقق من صلاحية الأدمن (صاحب المكتبة)
            if (!currentUser || currentUser.role !== 'admin') {
                container.innerHTML = `
                    <div class="max-w-xl mx-auto my-12 bg-white rounded-xl border border-slate-200 p-8 text-center">
                        <div class="w-12 h-12 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center text-xl mx-auto mb-3">
                            <i class="fa-solid fa-user-shield"></i>
                        </div>
                        <h3 class="text-base font-bold text-slate-900 mb-1">صلاحية أدمن مطلوبة</h3>
                        <p class="text-xs text-slate-500 max-w-sm mx-auto mb-5">
                            لوحة صاحب المكتبة مخصصة للإدارة فقط لمتابعة صافي الأرباح، أسعار الشراء، والمخزون، وسجل الرقابة.
                        </p>
                        <button onclick="window.App.Auth.quickLogin('u1')" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-5 rounded-lg text-xs transition inline-flex items-center gap-2">
                            <i class="fa-solid fa-key"></i>
                            <span>التبديل فوراً لحساب صاحب المكتبة (أ. أحمد)</span>
                        </button>
                    </div>
                `;
                return;
            }

            const analytics = window.App.Store.getFinancialAnalytics();
            const comps = window.App.Store.get('competitions') || [];
            const products = window.App.Store.get('products') || [];
            const clients = window.App.Store.get('clients') || [];
            const auditLogs = window.App.Store.get('auditLogs') || [];
            const settings = window.App.Store.get('settings') || {};
            const tab = this.activeTab;

            // العملاء المدينين
            const debtors = clients.filter(c => (c.totalDebt || 0) > 0);

            container.innerHTML = `
                <div class="space-y-5">

                    <!-- شريط العنوان والتبويبات الرئيسية -->
                    <div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full bg-purple-600"></span>
                                <h3 class="font-bold text-slate-900 text-sm">لوحة تحكم صاحب المكتبة (Admin Dashboard)</h3>
                            </div>
                            <span class="text-xs text-slate-500">إدارة الأرباح الصافية، المخزن بأسعار الشراء، منشئ المسابقات، وسجل الرقابة.</span>
                        </div>

                        <!-- التبويبات -->
                        <div class="flex items-center gap-1 overflow-x-auto text-xs font-semibold">
                            <button onclick="window.App.Admin.setTab('overview')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'overview' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-chart-line ml-1"></i> الأرباح والتقارير
                            </button>
                            <button onclick="window.App.Admin.setTab('competitions')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'competitions' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-layer-group ml-1"></i> منشئ المسابقات (${comps.length})
                            </button>
                            <button onclick="window.App.Admin.setTab('inventory')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'inventory' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-boxes-stacked ml-1"></i> المخزن والأسعار
                            </button>
                            <button onclick="window.App.Admin.setTab('debt')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'debt' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-users ml-1"></i> قائمة الآجل (${debtors.length})
                            </button>
                            <button onclick="window.App.Admin.setTab('audit')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'audit' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-shield-halved ml-1"></i> سجل الرقابة
                            </button>
                            <button onclick="window.App.Admin.setTab('settings')" class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded transition ${tab === 'settings' ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-gear ml-1"></i> الإعدادات
                            </button>
                        </div>
                    </div>

                    <!-- محتوى التبويب المختار -->
                    ${tab === 'overview' ? this.renderOverviewTab(analytics) : ''}
                    ${tab === 'competitions' ? this.renderCompetitionsTab(comps) : ''}
                    ${tab === 'inventory' ? this.renderInventoryTab(products) : ''}
                    ${tab === 'debt' ? this.renderDebtTab(debtors) : ''}
                    ${tab === 'audit' ? this.renderAuditTab(auditLogs) : ''}
                    ${tab === 'settings' ? this.renderSettingsTab(settings) : ''}

                    <!-- نافذة منشئ المسابقات المنبثقة (Modal) -->
                    <div id="compBuilderModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-2xl w-full p-5 sm:p-6 border border-slate-200 shadow-xl my-6 max-h-[90vh] overflow-y-auto">
                            <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                                <h3 id="compModalTitle" class="text-sm font-bold text-slate-900">منشئ المسابقات</h3>
                                <button onclick="window.App.Admin.closeCompModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <form onsubmit="window.App.Admin.handleSaveCompetition(event)" class="space-y-4 text-xs">
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">اسم المسابقة / المعهد *</label>
                                        <input type="text" id="compNameInput" placeholder="مثال: كلية الشرطة (ضباط متخصصين)" required class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الجهة الحكومية *</label>
                                        <input type="text" id="compCategoryInput" placeholder="مثال: وزارة الداخلية / وزارة الدفاع" required class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                    </div>
                                </div>

                                <div>
                                    <div class="flex items-center justify-between mb-2">
                                        <label class="font-bold text-slate-900">قائمة المراحل بالترتيب (FR-2.1):</label>
                                        <button type="button" onclick="window.App.Admin.addStageRow()" class="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded text-[11px] font-semibold border border-slate-200 transition">
                                            <i class="fa-solid fa-plus text-[10px] ml-1"></i> إضافة مرحلة تالية
                                        </button>
                                    </div>
                                    <div id="compStagesListContainer" class="space-y-2.5 max-h-64 overflow-y-auto pr-1"></div>
                                </div>

                                <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2.5 px-4 rounded-lg text-xs transition">
                                        حفظ ونشر المسابقة فورياً
                                    </button>
                                    <button type="button" onclick="window.App.Admin.closeCompModal()" class="px-4 py-2.5 border border-slate-300 rounded text-xs text-slate-600">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- نافذة إضافة/تعديل صنف بالمخزن (Modal) -->
                    <div id="productModal" class="fixed inset-0 bg-slate-900/50 hidden items-start sm:items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
                        <div class="bg-white rounded-xl max-w-lg w-full p-4 sm:p-5 border border-slate-200 shadow-xl max-h-[90vh] overflow-y-auto">
                            <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                                <h3 id="prodModalTitle" class="text-sm font-bold text-slate-900">بيانات الصنف بالمخزن</h3>
                                <button onclick="window.App.Admin.closeProductModal()" class="text-slate-400 hover:text-slate-700 p-1">
                                    <i class="fa-solid fa-xmark text-sm"></i>
                                </button>
                            </div>
                            <form onsubmit="window.App.Admin.handleSaveProduct(event)" class="space-y-3 text-xs">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">اسم الصنف أو الخدمة *</label>
                                    <input type="text" id="prodNameInput" placeholder="مثال: قلم جاف بريما أزرق" required class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs">
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الكود المختصر</label>
                                        <input type="text" id="prodCodeInput" placeholder="مثال: 205" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الباركود (Scanner)</label>
                                        <input type="text" id="prodBarcodeInput" placeholder="مثال: 6221005" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                </div>

                                <!-- أسعار الشراء والبيع (Admin Only) -->
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                                    <div>
                                        <label class="block font-bold text-slate-900 mb-1">سعر الشراء (التكلفة) *</label>
                                        <input type="number" id="prodBuyPriceInput" step="0.5" min="0" required class="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                        <span class="text-[10px] text-slate-400">سري للأدمن فقط</span>
                                    </div>
                                    <div>
                                        <label class="block font-bold text-slate-900 mb-1">سعر البيع للجمهور *</label>
                                        <input type="number" id="prodSellPriceInput" step="0.5" min="0" required class="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold">
                                    </div>
                                </div>

                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">الكمية بالمخزن</label>
                                        <input type="number" id="prodStockInput" min="0" value="50" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                    <div>
                                        <label class="block font-semibold text-slate-700 mb-1">حد تنبيه النقصان</label>
                                        <input type="number" id="prodMinStockInput" min="1" value="15" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono">
                                    </div>
                                </div>

                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1">التصنيف</label>
                                    <select id="prodCategoryInput" class="w-full p-1.5 bg-white border border-slate-300 rounded text-xs">
                                        <option value="stationery">أدوات مكتبية (تُخصم من المخزن)</option>
                                        <option value="binding">تكعيب وتغليف</option>
                                        <option value="print">خدمات تصوير وطباعة</option>
                                    </select>
                                </div>

                                <div class="pt-1">
                                    <label class="flex items-center gap-2 cursor-pointer">
                                        <input type="checkbox" id="prodIsServiceInput" class="rounded text-slate-900">
                                        <span class="text-slate-700 font-medium">خدمة مرنة (لا تُخصم من كميات المخزن)</span>
                                    </label>
                                </div>

                                <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
                                    <button type="submit" class="flex-1 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-bold py-2 px-4 rounded text-xs transition">
                                        حفظ الصنف
                                    </button>
                                    <button type="button" onclick="window.App.Admin.closeProductModal()" class="px-3 py-2 border border-slate-300 rounded text-xs text-slate-600">
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- صندوق ملاحظات حالات الاستخدام (UC-10) كمرجع للاختبار -->
                    <div class="mt-8 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                        <div class="font-bold text-slate-900 mb-1 flex items-center gap-2">
                            <i class="fa-solid fa-clipboard-check text-slate-600"></i>
                            <span>مرجع اختبار حالة الاستخدام (UC-10: منشئ المسابقات وإدارة المخزن وصافي الأرباح):</span>
                        </div>
                        <ul class="list-disc list-inside space-y-1 text-slate-600 text-[11px] mr-2">
                            <li><strong>منشئ المسابقات الديناميكي:</strong> اضغط على "إضافة مسابقة جديدة"، أضف مراحلها وأسعارها واحفظ؛ ستصبح المسابقة فورياً متاحة في شاشة الموظفين (التقديمات) وفي بوابة العميل بدون أي كود برمجي.</li>
                            <li><strong>المخزن بأسعار الشراء والبيع (FR-6.1):</strong> راجع قائمة الأصناف؛ تظهر لك أسعار التكلفة وهامش الربح المحسوب لكل صنف، وحدود التنبيه عند وصول المخزون لمستوى منخفض.</li>
                            <li><strong>تقرير صافي الأرباح الدقيق (FR-6.3):</strong> يحسب النظام صافي أرباح المكتبة بعد خصم أسعار الشراء للأدوات، وخصم توريدات فوري الحكومية، وخصم المصروفات اليومية.</li>
                            <li><strong>سجل الرقابة (Audit Trail):</strong> يسجل كل العمليات الحساسة (أسعار، مبيعات، حذف، وتعديل) باسم الموظف والوقت.</li>
                        </ul>
                    </div>

                </div>
            `;
        },

        // 1. تبويب نظرة عامة وصافي الربح
        renderOverviewTab: function (an) {
            return `
                <div class="space-y-4 animate-fade-in">
                    
                    <!-- كروت الأرباح وصافي الربح الحقيقي -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-slate-500 block">أرباح الأدوات المكتبية (بيع - شراء)</span>
                            <span class="text-xl font-bold font-mono text-slate-900 mt-1 block">${esc(an.stationeryProfit.toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">هامش ربح صافي</span>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-slate-500 block">صافي أتعاب التقديمات (بعد فوري)</span>
                            <span class="text-xl font-bold font-mono text-blue-900 mt-1 block">${esc(an.netAppsProfit.toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">المحصل: ${esc(an.totalAppsCollected)} ج.م | فوري: -${esc(an.totalFawryRemitted)} ج.م</span>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-slate-500 block">إيرادات التصوير والـ CV</span>
                            <span class="text-xl font-bold font-mono text-slate-900 mt-1 block">${esc((an.printServicesRevenue + an.totalCvRevenue).toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">تصوير: ${esc(an.printServicesRevenue)} ج.م | CV: ${esc(an.totalCvRevenue)} ج.م</span>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-4">
                            <span class="text-xs text-red-700 block">إجمالي المصروفات المسحوبة (-)</span>
                            <span class="text-xl font-bold font-mono text-red-800 mt-1 block">-${esc(an.totalExpenses.toFixed(1))} ج.م</span>
                            <span class="text-[10px] text-slate-400 mt-0.5 block">ورق، أحبار، ونثريات</span>
                        </div>
                    </div>

                    <!-- بطاقة صافي الربح الحقيقي الكلي + ديون السوق -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="md:col-span-2 bg-slate-900 text-white rounded-xl p-5 border border-slate-800 flex flex-col justify-between">
                            <div>
                                <span class="text-xs text-slate-400 block mb-1">صافي أرباح المكتبة الفعلي (Net Total Profit):</span>
                                <div class="text-3xl font-bold font-mono text-white mb-2">
                                    ${esc(an.netTotalProfit.toFixed(1))} ج.م
                                </div>
                                <p class="text-xs text-slate-300 leading-relaxed max-w-xl">
                                    محسوبة بعد خصم سعر شراء الأدوات المكتبية، خصم رسوم فوري المسددة للجهات الحكومية، وتصفية كافة المصروفات اليومية المسحوبة من الدرج.
                                </p>
                            </div>
                            <div class="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono mt-3">
                                <span>تقرير معتمد من النظام</span>
                                <span>نظام إدارة المكتبة v1.0</span>
                            </div>
                        </div>

                        <div class="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                            <div>
                                <span class="text-xs text-slate-500 block mb-1">إجمالي ديون السوق (الآجل):</span>
                                <div class="text-2xl font-bold font-mono text-amber-800 mb-2">
                                    ${esc(an.totalMarketDebt.toFixed(1))} ج.م
                                </div>
                                <p class="text-xs text-slate-500 leading-relaxed">
                                    مبالغ متبقية على العملاء من عمليات البيع بالآجل أو مراحل التقديمات غير المسددة بالكامل.
                                </p>
                            </div>
                            <button onclick="window.App.Admin.setTab('debt')" class="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 rounded text-xs transition border border-slate-200">
                                استعراض قائمة العملاء المدينين
                            </button>
                        </div>
                    </div>

                </div>
            `;
        },

        // 2. تبويب منشئ المسابقات (Dynamic Competition Builder)
        renderCompetitionsTab: function (comps) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex flex-wrap gap-2 items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">المسابقات المنشورة في النظام</h4>
                            <span class="text-[11px] text-slate-500">إضافة أو تعديل أي مسابقة يسمع فورياً في شاشة الموظفين وبوابة العميل.</span>
                        </div>
                        <button onclick="window.App.Admin.showNewCompModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3.5 rounded text-xs transition flex items-center gap-1.5">
                            <i class="fa-solid fa-plus text-xs"></i>
                            <span>إضافة مسابقة جديدة</span>
                        </button>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        ${comps.map(comp => `
                            <div class="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 transition text-xs space-y-3 flex flex-col justify-between">
                                <div>
                                    <div class="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-slate-100">
                                        <div>
                                            <span class="text-[10px] text-slate-400 block">${esc(comp.category)}</span>
                                            <h4 class="font-bold text-slate-900 text-sm mt-0.5">${esc(comp.title)}</h4>
                                        </div>
                                        <button onclick="window.App.Admin.toggleCompActive('${safeId(comp.id)}', ${!!comp.active})"
                                            class="px-2 py-0.5 rounded text-[10px] font-bold border transition ${comp.active ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}">
                                            ${comp.active ? 'نشطة ومفتوحة' : 'مغلقة مؤقتاً'}
                                        </button>
                                    </div>

                                    <!-- قائمة المراحل -->
                                    <div class="space-y-1.5">
                                        <span class="text-[10px] text-slate-400 block font-semibold">مراحل المسابقة (${(comp.stages || []).length}):</span>
                                        ${(comp.stages || []).map((s, idx) => `
                                            <div class="p-1.5 bg-slate-50 rounded border border-slate-200/80 flex items-center justify-between text-[11px]">
                                                <span class="truncate max-w-[170px]"><span class="font-mono text-slate-400">${idx + 1}.</span> ${esc(s.name)}</span>
                                                <span class="font-mono font-bold text-slate-800">${esc(s.price)} ج.م</span>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>

                                <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                    <button onclick="window.App.Admin.editComp('${safeId(comp.id)}')" class="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded text-[11px] font-semibold border border-slate-200 transition">
                                        <i class="fa-solid fa-pen-to-square text-[10px] ml-1"></i> تعديل المراحل
                                    </button>
                                    <button onclick="window.App.Admin.deleteComp('${safeId(comp.id)}')" class="text-slate-400 hover:text-red-700 text-xs p-1" title="حذف">
                                        <i class="fa-solid fa-trash-can"></i>
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        },

        // 3. تبويب المخزن بأسعار الشراء والبيع (FR-6.1)
        renderInventoryTab: function (products) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex flex-wrap gap-2 items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">المخزون وأسعار الشراء والبيع (خاص بالأدمن فقط)</h4>
                            <span class="text-[11px] text-slate-500">حساب هوامش الربح الصافية وتنبيهات إعادة الطلب.</span>
                        </div>
                        <button onclick="window.App.Admin.showNewProductModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-3.5 rounded text-xs transition flex items-center gap-1.5">
                            <i class="fa-solid fa-plus text-xs"></i>
                            <span>إضافة صنف جديد للمخزن</span>
                        </button>
                    </div>

                    <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div class="overflow-x-auto">
                            <table class="w-full min-w-[600px] text-right text-xs">
                                <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                                    <tr>
                                        <th class="p-3">الكود</th>
                                        <th class="p-3">اسم الصنف / الخدمة</th>
                                        <th class="p-3">النوع والتصنيف</th>
                                        <th class="p-3">سعر الشراء (التكلفة)</th>
                                        <th class="p-3">سعر البيع</th>
                                        <th class="p-3">هامش الربح</th>
                                        <th class="p-3">الرصيد بالمخزن</th>
                                        <th class="p-3 text-left">إجراءات</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${products.map(p => {
                                        const margin = (p.sellPrice || 0) - (p.buyPrice || 0);
                                        const isLow = !p.isService && p.stock <= (p.minStock || 15);
                                        const isOut = !p.isService && p.stock <= 0;

                                        return `
                                            <tr class="hover:bg-slate-50/70 transition">
                                                <td class="p-3 font-mono font-bold text-slate-700">#${esc(p.code || '-')}</td>
                                                <td class="p-3">
                                                    <span class="font-bold text-slate-900 block">${esc(p.name)}</span>
                                                    ${p.barcode ? `<span class="text-[10px] text-slate-400 font-mono">باركود: ${esc(p.barcode)}</span>` : ''}
                                                </td>
                                                <td class="p-3">
                                                    <span class="px-2 py-0.5 rounded text-[10px] font-medium ${p.isService ? 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-800'}">
                                                        ${p.isService ? 'خدمة مرنة' : 'أدوات مكتبية'}
                                                    </span>
                                                </td>
                                                <td class="p-3 font-mono text-slate-600 font-bold">${esc(p.buyPrice)} ج.م</td>
                                                <td class="p-3 font-mono text-slate-900 font-bold">${esc(p.sellPrice)} ج.م</td>
                                                <td class="p-3 font-mono font-bold ${margin > 0 ? 'text-emerald-800' : 'text-slate-500'}">
                                                    +${margin.toFixed(1)} ج.م
                                                </td>
                                                <td class="p-3 font-mono">
                                                    ${p.isService ? `
                                                        <span class="text-slate-400">-</span>
                                                    ` : `
                                                        <span class="font-bold ${isOut ? 'text-red-700' : isLow ? 'text-amber-800' : 'text-slate-800'}">
                                                            ${esc(p.stock)} قطعة
                                                        </span>
                                                        ${isLow ? '<span class="text-[10px] text-amber-700 block font-normal"><i class="fa-solid fa-triangle-exclamation text-amber-600 text-[10px] ml-1"></i> قارب على النفاد</span>' : ''}
                                                    `}
                                                </td>
                                                <td class="p-3 text-left">
                                                    <button onclick="window.App.Admin.editProduct('${safeId(p.id)}')" class="text-slate-600 hover:text-slate-900 p-1 ml-1" title="تعديل">
                                                        <i class="fa-solid fa-pen-to-square"></i>
                                                    </button>
                                                    <button onclick="window.App.Admin.deleteProduct('${safeId(p.id)}')" class="text-slate-400 hover:text-red-700 p-1" title="حذف">
                                                        <i class="fa-solid fa-trash-can"></i>
                                                    </button>
                                                </td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        },

        // 4. تبويب قائمة الآجل (Debtors Report)
        renderDebtTab: function (debtors) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">سجل العملاء المدينين (قائمة الآجل)</h4>
                            <span class="text-[11px] text-slate-500">متابعة المديونيات الناتجة عن تقديمات أو بيع آجل والتواصل المباشر.</span>
                        </div>
                    </div>

                    ${debtors.length === 0 ? `
                        <div class="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400 text-xs">
                            <i class="fa-solid fa-circle-check text-emerald-600 text-3xl mb-2 block"></i>
                            لا توجد أي مديونيات معلقة على العملاء حالياً. الحسابات خالصة بالكامل!
                        </div>
                    ` : `
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            ${debtors.map(client => `
                                <div class="bg-white border border-slate-200 rounded-xl p-4 text-xs space-y-3">
                                    <div class="flex items-start justify-between pb-2 border-b border-slate-100">
                                        <div>
                                            <h4 class="font-bold text-slate-900 text-sm">${esc(client.name)}</h4>
                                            <span class="text-[11px] text-slate-500 font-mono">${esc(client.phone || 'بدون تليفون')}</span>
                                        </div>
                                        <span class="bg-amber-50 text-amber-900 font-bold font-mono text-xs px-2 py-0.5 rounded border border-amber-200">
                                            عليه: ${esc(client.totalDebt)} ج.م
                                        </span>
                                    </div>

                                    <div class="space-y-1 text-slate-600 text-[11px]">
                                        <div class="flex items-center justify-between">
                                            <span class="text-slate-400">الرقم القومي:</span>
                                            <span class="font-mono">${esc(client.nationalId || 'غير مسجل')}</span>
                                        </div>
                                        ${client.hasTrustCard ? `
                                            <div class="p-1.5 bg-amber-50 rounded text-amber-900 text-[10px]">
                                                <i class="fa-solid fa-triangle-exclamation text-amber-600 text-xs ml-1"></i> يوجد بطاقة/ورق أمانة بالمكتبة: ${esc(client.trustCardNote || 'البطاقة الأصلية')}
                                            </div>
                                        ` : ''}
                                    </div>

                                    <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                        ${client.phone ? `
                                            <a href="${esc(window.App.Security.safeUrl(`https://wa.me/2${(client.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً أستاذ ${client.name}، نود تذكيركم بوجود متبقي حساب بمكتبة المتفوقين وقدره ${client.totalDebt} ج.م. شكراً لتعاونكم.`)}`, '#'))}"
                                                target="_blank" class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-1.5 px-3 rounded text-[11px] transition flex items-center gap-1">
                                                <i class="fa-brands fa-whatsapp text-xs"></i>
                                                <span>تذكير بالواتساب</span>
                                            </a>
                                        ` : ''}
                                        <button onclick="window.App.Admin.settleClientFullDebt('${safeId(client.id)}')" class="text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded text-[11px] font-semibold transition border border-slate-200 mr-auto">
                                            سداد كامل الدين
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>
            `;
        },

        settleClientFullDebt: function (clientId) {
            const clients = window.App.Store.get('clients') || [];
            const client = clients.find(c => c.id === clientId);
            if (!client || client.totalDebt <= 0) return;

            if (confirm(`تحصيل وسداد كامل مديونية العميل ${client.name} وقدرها ${client.totalDebt} ج.م؟`)) {
                const shift = window.App.Store.get('currentShift');
                const debt = client.totalDebt;
                client.totalDebt = 0;

                // تصفير متبقي الديون في كل طلبات التقديم الخاصة بهذا العميل لعدم تكرار التحصيل
                const apps = window.App.Store.get('applications') || [];
                apps.forEach(app => {
                    if (
                        (app.clientId && app.clientId === clientId) ||
                        (client.email && app.email && app.email.toLowerCase().trim() === client.email.toLowerCase().trim()) ||
                        (client.phone && app.phone === client.phone) ||
                        (client.nationalId && app.nationalId === client.nationalId)
                    ) {
                        if (app.remainingDebt > 0) {
                            app.paidAmount = (app.paidAmount || 0) + app.remainingDebt;
                            app.totalPaidHistory = (app.totalPaidHistory || 0) + app.remainingDebt;
                            app.remainingDebt = 0;
                        }
                    }
                });

                if (shift && shift.status === 'open') {
                    shift.applicationsCash = (shift.applicationsCash || 0) + debt;
                    shift.expectedCash = (shift.expectedCash || 0) + debt;
                }

                window.App.Store.logAudit('سداد آجل عميل', `تم تحصيل كامل دين العميل ${client.name} بمبلغ ${debt} ج.م`);
                window.App.Store.save();
                window.App.showToast(`تم سداد دين العميل ${client.name} وتحديث كافة طلباته بنجاح`, 'success');
                this.render();
            }
        },

        // 5. تبويب سجل الرقابة وحركات الموظفين (Audit Trail)
        renderAuditTab: function (logs) {
            return `
                <div class="space-y-4 animate-fade-in">
                    <div class="flex items-center justify-between">
                        <div>
                            <h4 class="text-xs font-bold text-slate-900">سجل الرقابة وتتبع الحركات (Audit Trail)</h4>
                            <span class="text-[11px] text-slate-500">تسجيل وتوثيق كافة العمليات الحساسة مع اسم المستخدم والوقت.</span>
                        </div>
                    </div>

                    <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div class="overflow-x-auto max-h-[500px]">
                            <table class="w-full min-w-[600px] text-right text-xs">
                                <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0 z-10">
                                    <tr>
                                        <th class="p-3">الوقت والتاريخ</th>
                                        <th class="p-3">المستخدم المسؤول</th>
                                        <th class="p-3">نوع الحركة</th>
                                        <th class="p-3">التفاصيل الكاملة</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${logs.map(log => `
                                        <tr class="hover:bg-slate-50/70 transition">
                                            <td class="p-3 font-mono text-[11px] text-slate-500">${esc(log.timestamp)}</td>
                                            <td class="p-3 font-bold text-slate-800">${esc(log.user)}</td>
                                            <td class="p-3">
                                                <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                                    ${esc(log.action)}
                                                </span>
                                            </td>
                                            <td class="p-3 text-slate-700 leading-relaxed">${esc(log.details)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        },

        // 6. تبويب الإعدادات العامة (General Settings)
        renderSettingsTab: function (settings) {
            return `
                <div class="max-w-2xl bg-white border border-slate-200 rounded-xl p-5 space-y-5 animate-fade-in">
                    <div>
                        <h4 class="text-sm font-bold text-slate-900">إعدادات النظام والمكتبة العامة (FR-6.2)</h4>
                        <span class="text-xs text-slate-500">أسعار الـ CV، نسب العربون، حسابات التحويل، وسياسة تطهير المرفقات.</span>
                    </div>

                    <form onsubmit="window.App.Admin.handleSaveSettings(event)" class="space-y-4 text-xs">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">سعر تصميم السيرة الذاتية (CV) الافتراضي (ج.م)</label>
                                <input type="number" id="settingCvPrice" value="${esc(settings.cvPrice || 80)}" min="10" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono font-bold">
                            </div>
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">نسبة العربون المطلوبة للـ CV (%)</label>
                                <input type="number" id="settingCvDeposit" value="${esc(settings.cvDepositPercent || 50)}" min="10" max="100" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono font-bold">
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">رقم محفظة فودافون كاش للاستقبال</label>
                                <input type="text" id="settingVodafoneCash" value="${esc(settings.vodafoneCashNumber || '01012345678')}" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono">
                            </div>
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">عنوان إنستا باي (InstaPay)</label>
                                <input type="text" id="settingInstaPay" value="${esc(settings.instaPayAddress || 'library.services@instapay')}" required class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono">
                            </div>
                        </div>

                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">مدة الاحتفاظ بمرفقات التقديمات المغلقة (بالأيام)</label>
                            <input type="number" id="settingRetentionDays" value="${esc(settings.retentionDays || 30)}" min="1" max="365" class="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs font-mono">
                            <span class="text-[10px] text-slate-400 mt-0.5 block">يتم حذف صور البطاقات والشهادات للطلبات المكتملة لتوفير المساحة بعد هذه المدة.</span>
                        </div>

                        <div class="pt-2 flex flex-wrap gap-2 items-center justify-between border-t border-slate-100">
                            <button type="submit" class="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-5 rounded text-xs transition">
                                حفظ الإعدادات
                            </button>
                            <button type="button" onclick="window.App.Admin.purgeAttachments()" class="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold py-1.5 px-3 rounded text-xs transition flex items-center gap-1.5">
                                <i class="fa-solid fa-broom text-xs"></i>
                                <span>تطهير وحذف المرفقات القديمة الآن</span>
                            </button>
                        </div>
                    </form>

                    <div class="pt-3 border-t border-slate-100">
                        <button type="button" onclick="window.App.resetDemoData()" class="text-[11px] text-slate-400 hover:text-slate-600 underline underline-offset-2 transition">
                            إعادة ضبط البيانات التجريبية
                        </button>
                    </div>
                </div>
            `;
        }
    };

    window.App.Admin = Admin;
})();
