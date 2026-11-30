/**
 * store.js - قاعدة البيانات التجريبية المشتركة (Mock Database & State Management)
 * نظام إدارة مكتبة التقديمات والتصوير والخدمات الطلابية
 */

(function () {
    const STORAGE_KEY = 'library_demo_db_v1';

    // البيانات الافتراضية الأولية (Realistic Egyptian Mock Data)
    const initialData = {
        users: [
            { id: 'u1', username: 'admin', name: 'أ. أحمد (صاحب المكتبة)', role: 'admin', pin: '1234', phone: '01011112222' },
            { id: 'u2', username: 'zeyad', name: 'زياد فتحي (موظف صباحي)', role: 'employee', pin: '1234', phone: '01022223333' },
            { id: 'u3', username: 'mohamed', name: 'محمد صابر (موظف مسائي)', role: 'employee', pin: '1234', phone: '01133334444' }
        ],
        currentUser: null, // المستخدم المسجل حالياً
        currentShift: null, // الوردية الحالية المفتوحة إن وجدت
        shifts: [
            {
                id: 'SH-1001',
                shiftType: 'صباحي',
                employeeId: 'u2',
                employeeName: 'زياد فتحي (موظف صباحي)',
                openedAt: '2026-11-29 08:30:00',
                closedAt: '2026-11-29 16:00:00',
                startFloat: 200,
                cashSales: 1450,
                applicationsCash: 650,
                fawryRemittanceTotal: 300,
                expensesTotal: 120,
                expectedCash: 1880,
                actualCash: 1880,
                variance: 0,
                walletsTotal: 450,
                status: 'closed'
            }
        ],
        competitions: [
            {
                id: 'comp_1',
                title: 'معهد معاوني الأمن (دفعة 2026)',
                category: 'وزارة الداخلية',
                active: true,
                badgeColor: 'blue',
                stages: [
                    { id: 1, name: 'سحب الملف وتسجيل الحساب الأولي', price: 150, papers: ['صورة بطاقة الرقم القومي سارية', 'صورة شهادة الإعدادية أو المؤهل', 'شهادة ميلاد مميكنة'] },
                    { id: 2, name: 'تقديم الأوراق الأساسية وتوريد الرسوم', price: 350, papers: ['أصل شهادة الميلاد', 'فيش جنائي موجه لقطاع التدريب', 'بيان درجات معتمد'] },
                    { id: 3, name: 'متابعة مواعيد الاختبارات وطباعة الكارت الذكي', price: 100, papers: ['رقم القيد وكود الطالب', 'كارت التردد القديم'] }
                ]
            },
            {
                id: 'comp_2',
                title: 'الكلية الحربية والجامعات العسكرية',
                category: 'وزارة الدفاع',
                active: true,
                badgeColor: 'emerald',
                stages: [
                    { id: 1, name: 'التسجيل الإلكتروني المبدئي وطباعة بطاقة التردد', price: 200, papers: ['صورة بطاقة الطالب والوالد', 'بيان درجات ثانوية عامة / أزهرية'] },
                    { id: 2, name: 'سحب الملف وإعداد وثائق القيد العائلي', price: 400, papers: ['القيد العائلي للوالد والجدين', 'شهادة المؤهل الأصلية'] }
                ]
            },
            {
                id: 'comp_3',
                title: 'تصريح السفر والخدمة العسكرية (إلكترونياً)',
                category: 'إدارة التجنيد والتعبئة',
                active: true,
                badgeColor: 'amber',
                stages: [
                    { id: 1, name: 'الاستعلام ودفع رسوم الإذن إلكترونياً', price: 80, papers: ['صورة بطاقة الرقم القومي', 'صورة شهادة التأجيل أو الإعفاء', 'جواز السفر'] }
                ]
            }
        ],
        clients: [
            {
                id: 'cl_1',
                name: 'محمود عبد الرازق حسن',
                nationalId: '29905151234567',
                phone: '01098765432',
                govUsername: 'mahmoud.razek@gmail.com',
                govPasswordEncrypted: 'Gov#Pass@2026',
                hasTrustCard: true,
                trustCardNote: 'تم ترك بطاقة الرقم القومي لحين إحضار باقي الحساب',
                totalDebt: 50,
                createdAt: '2026-11-25'
            },
            {
                id: 'cl_2',
                name: 'إبراهيم السيد محمد',
                nationalId: '30101011409876',
                phone: '01155443322',
                govUsername: 'ebrahim.sayed@gmail.com',
                govPasswordEncrypted: 'Pass*9922',
                hasTrustCard: false,
                trustCardNote: '',
                totalDebt: 0,
                createdAt: '2026-11-28'
            }
        ],
        applications: [
            {
                id: 'APP-2026-01',
                clientId: 'cl_1',
                clientName: 'محمود عبد الرازق حسن',
                nationalId: '29905151234567',
                phone: '01098765432',
                competitionId: 'comp_1',
                competitionTitle: 'معهد معاوني الأمن (دفعة 2026)',
                currentStageId: 1,
                currentStageName: 'سحب الملف وتسجيل الحساب الأولي',
                status: 'تم عمل الحساب - بانتظار القبول', // 'قيد مراجعة الدفع', 'جاري التنفيذ', 'تم عمل الحساب - بانتظار القبول', 'مطلوب أوراق المرحلة التالية', 'مكتمل'
                stagePrice: 150,
                paidAmount: 100,
                totalPaidHistory: 100,
                stagePayments: [
                    { stageId: 1, stageName: 'سحب الملف وتسجيل الحساب الأولي', price: 150, paid: 100, date: '2026-11-25' }
                ],
                remainingDebt: 50,
                paymentMethod: 'كاش',
                fawryFee: 65, // رسوم حكومية وردت عبر فوري
                fawryDone: true,
                govEmail: 'mahmoud.razek@gmail.com',
                govPassword: 'Gov#Pass@2026',
                lastMessage: 'تم إنشاء الحساب بنجاح، ننتظر تحديد موعد سحب الملف',
                attachments: [
                    { name: 'بطاقة_الرقم_القومي.jpg', url: 'https://placehold.co/400x250/png?text=National+ID', uploadedAt: '2026-11-25' }
                ],
                createdAt: '2026-11-25 10:15:00'
            }
        ],
        products: [
            // خدمات التصوير والطباعة (لا تُخصم من المخزون، بل تُسجل مبيعات)
            { id: 'p1', code: '101', name: 'تصوير مستندات A4 (أبيض وأسود)', type: 'service', category: 'print', buyPrice: 0, sellPrice: 1.5, stock: 9999, isService: true },
            { id: 'p2', code: '102', name: 'طباعة ألوان A4 ورق عالي الجودة', type: 'service', category: 'print', buyPrice: 0, sellPrice: 5.0, stock: 9999, isService: true },
            { id: 'p3', code: '103', name: 'سكانر ومسح مستندات ضوئياً (PDF)', type: 'service', category: 'service', buyPrice: 0, sellPrice: 3.0, stock: 9999, isService: true },
            { id: 'p4', code: '104', name: 'تكعيب سلك حلزوني + غلاف بلاستيك', type: 'item', category: 'binding', buyPrice: 7.0, sellPrice: 25.0, stock: 80, minStock: 20, isService: false },
            // أدوات مكتبية (تُخصم فوراً من المخزون)
            { id: 'p5', code: '201', barcode: '6221001', name: 'قلم جاف بريما أزرق 0.7', type: 'item', category: 'stationery', buyPrice: 4.5, sellPrice: 7.0, stock: 90, minStock: 20, isService: false },
            { id: 'p6', code: '202', barcode: '6221002', name: 'دوسيه بلاستيك بكبسولة A4', type: 'item', category: 'stationery', buyPrice: 6.0, sellPrice: 12.0, stock: 42, minStock: 15, isService: false },
            { id: 'p7', code: '203', barcode: '6221003', name: 'حافظة شفافة حرف U (باكت 10)', type: 'item', category: 'stationery', buyPrice: 15.0, sellPrice: 25.0, stock: 8, minStock: 10, isService: false },
            { id: 'p8', code: '204', barcode: '6221004', name: 'كوريكتور شريط تيب ميت أصلي', type: 'item', category: 'stationery', buyPrice: 12.0, sellPrice: 20.0, stock: 16, minStock: 10, isService: false }
        ],
        sales: [],
        cvOrders: [
            {
                id: 'CV-101',
                clientName: 'طارق حسام الدين علي',
                phone: '01224466880',
                lang: 'en',
                status: 'قيد المراجعة', // 'قيد المراجعة', 'جاري التنفيذ', 'جاهز للاستلام', 'تم التسليم'
                totalPrice: 80,
                depositPaid: 40,
                remainingDebt: 40,
                paymentMethod: 'فودافون كاش',
                transactionProof: 'https://placehold.co/300x500/png?text=Vodafone+Cash+Receipt',
                avatarUrl: 'https://placehold.co/200x200/png?text=Photo',
                data: {
                    title: 'محاسب مالي حديث التخرج',
                    education: 'بكالوريوس تجارة - جامعة القاهرة 2025 بتقدير جيد جداً',
                    experience: 'تدريب صيفي بالبنك الأهلي المصري لمدة 3 أشهر',
                    courses: 'شهادة كورس إكسيل متقدم Excel Advanced + PFA',
                    skills: 'تحليل مالي، إعداد القوائم المالية، اللغة الإنجليزية بمستوى جيد جداً'
                },
                createdAt: '2026-11-29 18:20:00'
            }
        ],
        expenses: [
            { id: 'exp_1', shiftId: 'SH-1001', category: 'ورق تصوير', title: 'شراء 3 رزم ورق تصوير برجا 80 جم', amount: 390, user: 'زياد فتحي', timestamp: '2026-11-29 11:00:00' }
        ],
        fawryRemittances: [
            { id: 'faw_1', shiftId: 'SH-1001', applicationId: 'APP-2026-01', clientName: 'محمود عبد الرازق حسن', amount: 65, serviceName: 'رسوم سحب ملف معهد معاوني الأمن', timestamp: '2026-11-29 12:30:00' }
        ],
        auditLogs: [
            { id: 'log_1', action: 'تهيئة النظام', details: 'تم تشغيل النظام بالبيانات التجريبية لأول مرة', user: 'النظام', timestamp: '2026-11-30 08:00:00' }
        ],
        settings: {
            libraryName: 'مكتبة المتفوقين للخدمات الطلابية والتقديمات',
            phone: '01099887766',
            address: 'بجوار مجمع الكليات - شارع الجامعة - مصر',
            cvPrice: 80,
            cvDepositPercent: 50,
            vodafoneCashNumber: '01012345678',
            instaPayAddress: 'library.services@instapay',
            retentionDays: 30
        }
    };

    // كائن إدارة البيانات (Store)
    window.App = window.App || {};

    const Store = {
        data: null,
        listeners: [],

        init: function () {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                try {
                    this.data = JSON.parse(raw);
                    // التحقق من اكتمال الجداول
                    for (let key in initialData) {
                        if (!(key in this.data)) {
                            this.data[key] = initialData[key];
                        }
                    }
                } catch (e) {
                    console.error('فشل قراءة البيانات من localStorage، جاري استعادة البيانات الافتراضية:', e);
                    this.data = JSON.parse(JSON.stringify(initialData));
                    this.save();
                }
            } else {
                this.data = JSON.parse(JSON.stringify(initialData));
                this.save();
            }
        },

        save: function () {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
                this.notify();
            } catch (e) {
                console.error('فشل حفظ البيانات:', e);
            }
        },

        reset: function () {
            this.data = JSON.parse(JSON.stringify(initialData));
            this.save();
            this.logAudit('إعادة ضبط البيانات', 'تمت استعادة كافة البيانات التجريبية الافتراضية');
            return true;
        },

        get: function (key) {
            return this.data ? this.data[key] : null;
        },

        set: function (key, value) {
            if (!this.data) this.init();
            this.data[key] = value;
            this.save();
        },

        // تسجيل العمليات في سجل الرقابة (Audit Trail)
        logAudit: function (action, details, userName) {
            const user = userName || (this.data.currentUser ? this.data.currentUser.name : 'النظام');
            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const logEntry = {
                id: 'log_' + Date.now(),
                action: action,
                details: details,
                user: user,
                timestamp: timeStr
            };
            this.data.auditLogs.unshift(logEntry);
            if (this.data.auditLogs.length > 200) {
                this.data.auditLogs.pop();
            }
            this.save();
        },

        // تسجيل الدخول
        loginUser: function (userId) {
            const user = this.data.users.find(u => u.id === userId);
            if (user) {
                this.data.currentUser = user;
                this.logAudit('تسجيل دخول', `قام ${user.name} بالدخول للنظام`);
                this.save();
                return user;
            }
            return null;
        },

        // تسجيل الخروج
        logoutUser: function () {
            if (this.data.currentUser) {
                this.logAudit('تسجيل خروج', `قام ${this.data.currentUser.name} بالخروج من النظام`);
                this.data.currentUser = null;
                this.save();
            }
        },

        // فتح وردية جديدة
        openShift: function (shiftType, startFloat) {
            const currentUser = this.data.currentUser;
            if (!currentUser) throw new Error('لا يوجد مستخدم مسجل للدخول');
            if (this.data.currentShift) throw new Error('توجد وردية مفتوحة بالفعل');

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const shiftId = 'SH-' + Math.floor(1000 + Math.random() * 9000);

            const newShift = {
                id: shiftId,
                shiftType: shiftType, // 'صباحي' أو 'مسائي'
                employeeId: currentUser.id,
                employeeName: currentUser.name,
                openedAt: timeStr,
                closedAt: null,
                startFloat: parseFloat(startFloat) || 0,
                cashSales: 0,
                applicationsCash: 0,
                fawryRemittanceTotal: 0,
                expensesTotal: 0,
                walletsTotal: 0,
                expectedCash: parseFloat(startFloat) || 0,
                actualCash: null,
                variance: 0,
                status: 'open'
            };

            this.data.currentShift = newShift;
            this.logAudit('فتح وردية', `تم فتح وردية ${shiftType} رقم ${shiftId} بعهدة ${startFloat} ج.م بواسطة ${currentUser.name}`);
            this.save();
            return newShift;
        },

        // تسجيل عملية بيع جديدة (POS) - FR-1.3 و FR-1.4 و UC-02
        recordSale: function (saleData) {
            const currentUser = this.data.currentUser;
            const currentShift = this.data.currentShift;
            if (!currentUser) throw new Error('يجب تسجيل الدخول أولاً');
            if (!currentShift || currentShift.status !== 'open') throw new Error('لا توجد وردية مفتوحة');

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const saleId = 'INV-' + Date.now().toString().slice(-6);

            const sale = {
                id: saleId,
                shiftId: currentShift.id,
                cashierId: currentUser.id,
                cashierName: currentUser.name,
                items: saleData.items || [],
                subtotal: parseFloat(saleData.subtotal) || 0,
                discount: parseFloat(saleData.discount) || 0,
                total: parseFloat(saleData.total) || 0,
                paymentMethod: saleData.paymentMethod || 'كاش',
                paidAmount: parseFloat(saleData.paidAmount) || 0,
                remainingDebt: parseFloat(saleData.remainingDebt) || 0,
                clientId: saleData.clientId || null,
                clientName: saleData.clientName || null,
                timestamp: timeStr
            };

            // 1. خصم كمية الأدوات المكتبية من المخزن (تجاهل خدمات التصوير والطباعة الورقية - FR-1.3)
            sale.items.forEach(cartItem => {
                const prod = this.data.products.find(p => p.id === cartItem.id);
                if (prod && !prod.isService) {
                    prod.stock = Math.max(0, (prod.stock || 0) - (cartItem.qty || 1));
                }
            });

            // 2. تحديث حسابات الوردية الحالية
            if (sale.paymentMethod === 'كاش') {
                currentShift.cashSales = (currentShift.cashSales || 0) + sale.paidAmount;
                currentShift.expectedCash = (currentShift.expectedCash || 0) + sale.paidAmount;
            } else if (sale.paymentMethod === 'فودافون كاش' || sale.paymentMethod === 'إنستا باي') {
                currentShift.walletsTotal = (currentShift.walletsTotal || 0) + sale.paidAmount;
            } else if (sale.paymentMethod === 'آجل' || sale.paymentMethod === 'دفع جزئي') {
                // في حالة الدفع الجزئي، المبلغ المدفوع يدخل الكاش، والمتبقي آجل
                if (sale.paidAmount > 0) {
                    currentShift.cashSales = (currentShift.cashSales || 0) + sale.paidAmount;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + sale.paidAmount;
                }
            }

            // 3. إذا كان هناك متبقي آجل مربوط بعميل، نسجله كمديونية على العميل
            if (sale.remainingDebt > 0 && sale.clientId) {
                const client = this.data.clients.find(c => c.id === sale.clientId);
                if (client) {
                    client.totalDebt = (client.totalDebt || 0) + sale.remainingDebt;
                }
            }

            // 4. حفظ الفاتورة في قائمة المبيعات
            this.data.sales = this.data.sales || [];
            this.data.sales.unshift(sale);

            // 5. تسجيل العملية في سجل الرقابة
            this.logAudit(
                'بيع سريع (POS)',
                `فاتورة #${sale.id} بقيمة ${sale.total} ج.م [${sale.paymentMethod}] بواسطة ${currentUser.name}`
            );

            this.save();
            return sale;
        },

        // إنشاء عميل سريع من شاشة البيع
        createQuickClient: function (name, phone, nationalId) {
            const newClient = {
                id: 'cl_' + Date.now().toString().slice(-5),
                name: name.trim(),
                phone: (phone || '').trim(),
                nationalId: (nationalId || '').trim(),
                govUsername: '',
                govPasswordEncrypted: '',
                hasTrustCard: false,
                trustCardNote: '',
                totalDebt: 0,
                createdAt: new Date().toLocaleDateString('ar-EG')
            };

            this.data.clients.push(newClient);
            this.logAudit('إضافة عميل سريع', `تم إنشاء ملف عميل جديد: ${newClient.name} (${newClient.phone})`);
            this.save();
            return newClient;
        },

        // إنشاء طلب تقديم جديد (FR-2.1, FR-2.3, UC-03)
        createApplication: function (appData) {
            const currentUser = this.data.currentUser;
            const currentShift = this.data.currentShift;

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const appId = 'APP-' + new Date().getFullYear() + '-' + Math.floor(100 + Math.random() * 900);

            // التحقق من وجود العميل أو إنشائه
            let client = this.data.clients.find(c => c.id === appData.clientId || (appData.nationalId && c.nationalId === appData.nationalId));
            if (!client && appData.clientName) {
                client = this.createQuickClient(appData.clientName, appData.phone, appData.nationalId);
            }

            const stagePrice = parseFloat(appData.stagePrice) || 0;
            const paidAmount = parseFloat(appData.paidAmount) || 0;
            const remainingDebt = Math.max(0, stagePrice - paidAmount);

            const newApp = {
                id: appId,
                clientId: client ? client.id : null,
                clientName: client ? client.name : appData.clientName,
                nationalId: client ? client.nationalId : appData.nationalId,
                phone: client ? client.phone : appData.phone,
                competitionId: appData.competitionId,
                competitionTitle: appData.competitionTitle,
                currentStageId: appData.stageId || 1,
                currentStageName: appData.stageName || 'المرحلة الأولى',
                status: appData.status || (paidAmount >= stagePrice ? 'جاري التنفيذ' : 'قيد مراجعة الدفع'),
                stagePrice: stagePrice,
                paidAmount: paidAmount,
                totalPaidHistory: (appData.status === 'قيد مراجعة الدفع' || (!appData.status && paidAmount < stagePrice)) ? 0 : paidAmount,
                stagePayments: (appData.status === 'قيد مراجعة الدفع' || (!appData.status && paidAmount < stagePrice)) ? [] : [
                    { stageId: appData.stageId || 1, stageName: appData.stageName || 'المرحلة الأولى', price: stagePrice, paid: paidAmount, date: timeStr }
                ],
                remainingDebt: remainingDebt,
                paymentMethod: appData.paymentMethod || 'كاش',
                fawryFee: 0,
                fawryDone: false,
                govEmail: appData.govEmail || (client ? client.govUsername : ''),
                govPassword: appData.govPassword || (client ? client.govPasswordEncrypted : ''),
                lastMessage: appData.lastMessage || 'تم استلام طلب التقديم وبدء الإجراءات',
                attachments: appData.attachments || [],
                createdAt: timeStr
            };

            // إذا تم سداد كاش داخل وردية مفتوحة (فقط إذا لم يكن الطلب أونلاين بانتظار مراجعة الدفع)
            if (currentShift && currentShift.status === 'open' && paidAmount > 0 && newApp.status !== 'قيد مراجعة الدفع') {
                if (newApp.paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + paidAmount;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + paidAmount;
                } else if (newApp.paymentMethod === 'فودافون كاش' || newApp.paymentMethod === 'إنستا باي') {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + paidAmount;
                }
            }

            // قيد المتبقي كمديونية على العميل
            if (client && remainingDebt > 0) {
                client.totalDebt = (client.totalDebt || 0) + remainingDebt;
            }

            // تحديث بيانات الحساب الحكومي إذا أدخلت
            if (client && (appData.govEmail || appData.govPassword)) {
                if (appData.govEmail) client.govUsername = appData.govEmail;
                if (appData.govPassword) client.govPasswordEncrypted = appData.govPassword;
            }

            this.data.applications.unshift(newApp);
            this.logAudit(
                'إنشاء تقديم جديد',
                `طلب تقديم #${appId} (${newApp.competitionTitle}) للعميل ${newApp.clientName} بقيمة ${stagePrice} ج.م`
            );

            this.save();
            return newApp;
        },

        // تحديث مرحلة التقديم (الانتقال للمرحلة التالية - FR-2.2, FR-2.3, UC-04)
        advanceApplicationStage: function (appId, nextStage, paidAmount, paymentMethod) {
            const app = this.data.applications.find(a => a.id === appId);
            if (!app) throw new Error('طلب التقديم غير موجود');

            const currentShift = this.data.currentShift;
            const stagePrice = parseFloat(nextStage.price) || 0;
            const paid = parseFloat(paidAmount) || 0;
            const debt = Math.max(0, stagePrice - paid);

            app.currentStageId = nextStage.id;
            app.currentStageName = nextStage.name;
            app.stagePrice = stagePrice;
            app.paidAmount = paid;
            app.totalPaidHistory = (app.totalPaidHistory || 0) + paid;
            if (!app.stagePayments) app.stagePayments = [];
            app.stagePayments.push({
                stageId: nextStage.id,
                stageName: nextStage.name,
                price: stagePrice,
                paid: paid,
                date: new Date().toLocaleDateString('ar-EG')
            });
            app.remainingDebt = debt;
            app.paymentMethod = paymentMethod || 'كاش';
            app.status = 'جاري التنفيذ';
            app.lastMessage = `تم تفعيل ${nextStage.name} وتحديث حالة الطلب`;

            // تسجيل المالية في الوردية
            if (currentShift && currentShift.status === 'open' && paid > 0) {
                if (paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + paid;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + paid;
                } else if (paymentMethod === 'فودافون كاش' || paymentMethod === 'إنستا باي') {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + paid;
                }
            }

            // تحديث دين العميل إن وجد متبقي
            if (app.clientId && debt > 0) {
                const client = this.data.clients.find(c => c.id === app.clientId);
                if (client) {
                    client.totalDebt = (client.totalDebt || 0) + debt;
                }
            }

            this.logAudit(
                'ترقية مرحلة التقديم',
                `تم نقل طلب #${app.id} إلى (${nextStage.name}) بتكلفة ${stagePrice} ج.م`
            );

            this.save();
            return app;
        },

        // تحديث حالة الطلب والرسالة (FR-2.6, UC-06)
        updateApplicationStatus: function (appId, newStatus, message) {
            const app = this.data.applications.find(a => a.id === appId);
            if (!app) throw new Error('طلب التقديم غير موجود');

            if (newStatus) app.status = newStatus;
            if (message) app.lastMessage = message;

            this.logAudit(
                'تحديث حالة تقديم',
                `تم تحديث طلب #${app.id} إلى [${app.status}] مع رسالة: "${message || app.lastMessage}"`
            );

            this.save();
            return app;
        },

        // تأكيد استلام تحويل التقديم وبدء التنفيذ (للطلبات الواردة من بوابة العميل)
        confirmApplicationPayment: function (appId) {
            const app = this.data.applications.find(a => a.id === appId);
            if (!app) throw new Error('طلب التقديم غير موجود');

            app.status = 'جاري التنفيذ';
            app.lastMessage = 'تم تأكيد استلام التحويل من قِبل المكتبة، وجاري مراجعة الأوراق وتنفيذ المعاملة الحكومية';
            app.totalPaidHistory = (app.totalPaidHistory || 0) + (app.paidAmount || 0);
            if (!app.stagePayments) app.stagePayments = [];
            app.stagePayments.push({
                stageId: app.currentStageId,
                stageName: app.currentStageName,
                price: app.stagePrice,
                paid: app.paidAmount,
                date: new Date().toLocaleDateString('ar-EG')
            });

            const currentShift = this.data.currentShift;
            if (currentShift && currentShift.status === 'open' && app.paidAmount > 0) {
                if (app.paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + app.paidAmount;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + app.paidAmount;
                } else {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + app.paidAmount;
                }
            }

            this.logAudit('تأكيد تحويل تقديم', `تم تأكيد استلام تحويل طلب التقديم #${app.id} بقيمة ${app.paidAmount} ج.م [${app.paymentMethod}] وتحويله للتنفيذ`);
            this.save();
            return app;
        },

        // تحديث بيانات الحساب الحكومي للعميل (FR-2.4)
        updateClientGovAccount: function (clientId, govEmail, govPassword) {
            const client = this.data.clients.find(c => c.id === clientId);
            if (!client) throw new Error('العميل غير موجود');

            client.govUsername = govEmail.trim();
            client.govPasswordEncrypted = govPassword.trim();

            // تحديث الطلبات المرتبطة
            this.data.applications.forEach(a => {
                if (a.clientId === clientId) {
                    a.govEmail = client.govUsername;
                    a.govPassword = client.govPasswordEncrypted;
                }
            });

            this.logAudit('تحديث حساب حكومي', `تم تحديث بيانات الدخول الحكومية للعميل ${client.name}`);
            this.save();
            return client;
        },

        // تحديث أمانة بطاقة/ورق العميل (FR-2.4)
        updateClientTrustCard: function (clientId, hasTrustCard, note) {
            const client = this.data.clients.find(c => c.id === clientId);
            if (!client) throw new Error('العميل غير موجود');

            client.hasTrustCard = !!hasTrustCard;
            client.trustCardNote = (note || '').trim();

            this.logAudit(
                'تحديث بطاقة أمانة',
                `تم ${hasTrustCard ? 'إثبات استلام' : 'تسليم'} بطاقة/ورق أمانة للعميل ${client.name}`
            );
            this.save();
            return client;
        },

        // ==================== موديول السيرة الذاتية (CV Management - FR-3.1, FR-3.2, FR-3.3, UC-07) ====================
        
        // إنشاء طلب CV جديد
        createCvOrder: function (cvData) {
            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const cvId = 'CV-' + Math.floor(100 + Math.random() * 900);
            const totalPrice = parseFloat(cvData.totalPrice) || (this.data.settings?.cvPrice || 80);
            const depositPaid = parseFloat(cvData.depositPaid) || 0;
            const remainingDebt = Math.max(0, totalPrice - depositPaid);

            const newOrder = {
                id: cvId,
                clientName: cvData.clientName.trim(),
                phone: cvData.phone.trim(),
                lang: cvData.lang || 'ar',
                status: cvData.status || (depositPaid > 0 ? 'قيد المراجعة' : 'بانتظار الدفع'),
                totalPrice: totalPrice,
                depositPaid: depositPaid,
                remainingDebt: remainingDebt,
                paymentMethod: cvData.paymentMethod || 'فودافون كاش',
                transactionProof: cvData.transactionProof || 'https://placehold.co/300x500/png?text=Receipt',
                avatarUrl: cvData.avatarUrl || 'https://placehold.co/200x200/png?text=Photo',
                data: cvData.data || {
                    title: '',
                    education: '',
                    experience: '',
                    courses: '',
                    skills: ''
                },
                createdAt: timeStr
            };

            this.data.cvOrders.unshift(newOrder);
            this.logAudit('طلب CV جديد', `تم إنشاء طلب سيرة ذاتية #${cvId} للعميل ${newOrder.clientName}`);
            this.save();
            return newOrder;
        },

        // تأكيد دفع العربون / كامل المبلغ للـ CV (FR-3.2, UC-07)
        confirmCvPayment: function (orderId) {
            const order = this.data.cvOrders.find(o => o.id === orderId);
            if (!order) throw new Error('طلب الـ CV غير موجود');

            const currentShift = this.data.currentShift;
            order.status = 'جاري التنفيذ';

            // تسجيل الدفعة في الوردية المفتوحة
            if (currentShift && currentShift.status === 'open' && order.depositPaid > 0) {
                if (order.paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + order.depositPaid;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + order.depositPaid;
                } else if (order.paymentMethod === 'فودافون كاش' || order.paymentMethod === 'إنستا باي') {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + order.depositPaid;
                }
            }

            this.logAudit('تأكيد دفع CV', `تم تأكيد استلام ${order.depositPaid} ج.م [${order.paymentMethod}] لطلب #${order.id} وتحويله للتنفيذ`);
            this.save();
            return order;
        },

        // تحديث حالة الـ CV (جاهز للاستلام / تم التسليم)
        updateCvStatus: function (orderId, newStatus) {
            const order = this.data.cvOrders.find(o => o.id === orderId);
            if (!order) throw new Error('طلب الـ CV غير موجود');

            order.status = newStatus;
            this.logAudit('تحديث حالة CV', `تم تغيير حالة طلب #${order.id} إلى [${newStatus}]`);
            this.save();
            return order;
        },

        // تحصيل متبقي الـ CV عند الاستلام (UC-07)
        settleCvRemaining: function (orderId) {
            const order = this.data.cvOrders.find(o => o.id === orderId);
            if (!order || order.remainingDebt <= 0) return;

            const currentShift = this.data.currentShift;
            const remaining = order.remainingDebt;

            order.depositPaid += remaining;
            order.remainingDebt = 0;
            order.status = 'تم التسليم';

            if (currentShift && currentShift.status === 'open') {
                currentShift.applicationsCash = (currentShift.applicationsCash || 0) + remaining;
                currentShift.expectedCash = (currentShift.expectedCash || 0) + remaining;
            }

            this.logAudit('تحصيل باقي CV', `تم تحصيل باقي طلب #${order.id} بمبلغ ${remaining} ج.م نقداً عند التسليم`);
            this.save();
            return order;
        },

        // ==================== موديول الدرج، المصروفات، فوري، وتقفيل الوردية (FR-4.1, FR-4.2, FR-4.3, UC-05, UC-09) ====================

        // إضافة مصروف يومي مسحوب من الدرج (FR-4.2)
        addExpense: function (expData) {
            const currentShift = this.data.currentShift;
            if (!currentShift || currentShift.status !== 'open') throw new Error('لا توجد وردية مفتوحة للدرج');

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const amount = parseFloat(expData.amount) || 0;

            if (amount <= 0) throw new Error('مبلغ المصروف غير صالح');

            const newExp = {
                id: 'exp_' + Date.now().toString().slice(-6),
                shiftId: currentShift.id,
                category: expData.category || 'نثريات',
                title: expData.title.trim(),
                amount: amount,
                user: this.data.currentUser?.name || 'الموظف',
                timestamp: timeStr
            };

            this.data.expenses.unshift(newExp);

            // خصم من رصيد الكاش المتوقع وإضافته لإجمالي المصروفات
            currentShift.expensesTotal = (currentShift.expensesTotal || 0) + amount;
            currentShift.expectedCash = Math.max(0, (currentShift.expectedCash || 0) - amount);

            this.logAudit('تسجيل مصروف', `تم سحب ${amount} ج.م لبند (${newExp.category} - ${newExp.title}) من الدرج`);
            this.save();
            return newExp;
        },

        // إضافة توريد رسوم فوري مربوط بطلب تقديم (FR-4.1, UC-05)
        addFawryRemittance: function (remitData) {
            const currentShift = this.data.currentShift;
            if (!currentShift || currentShift.status !== 'open') throw new Error('لا توجد وردية مفتوحة للدرج');

            const amount = parseFloat(remitData.amount) || 0;
            if (amount <= 0) throw new Error('مبلغ توريد فوري غير صالح');

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');

            const newRemittance = {
                id: 'faw_' + Date.now().toString().slice(-6),
                shiftId: currentShift.id,
                applicationId: remitData.applicationId || '',
                clientName: remitData.clientName || 'عميل فوري',
                serviceName: remitData.serviceName || 'رسوم جهات حكومية',
                amount: amount,
                timestamp: timeStr
            };

            this.data.fawryRemittances.unshift(newRemittance);

            // تحديث طلب التقديم المرتبط إن وجد
            if (remitData.applicationId) {
                const app = this.data.applications.find(a => a.id === remitData.applicationId);
                if (app) {
                    app.fawryFee = (app.fawryFee || 0) + amount;
                    app.fawryDone = true;
                }
            }

            // يخصم تلقائياً من رصيد الدرج النقدي
            currentShift.fawryRemittanceTotal = (currentShift.fawryRemittanceTotal || 0) + amount;
            currentShift.expectedCash = Math.max(0, (currentShift.expectedCash || 0) - amount);

            this.logAudit('توريد فوري حكومي', `تم سداد وتوريد فوري بقيمة ${amount} ج.م لـ (${newRemittance.serviceName})`);
            this.save();
            return newRemittance;
        },

        // إغلاق وتقفيل الوردية الحالية (FR-4.3, UC-09)
        closeCurrentShift: function (actualCash, nextShiftFloat, notes) {
            const currentShift = this.data.currentShift;
            if (!currentShift || currentShift.status !== 'open') throw new Error('لا توجد وردية مفتوحة لإغلاقها');

            const actual = parseFloat(actualCash) || 0;
            const expected = currentShift.expectedCash || 0;
            const variance = actual - expected; // 0 = مطابقة، موجب = زيادة، سالب = عجز

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');

            currentShift.closedAt = timeStr;
            currentShift.actualCash = actual;
            currentShift.variance = variance;
            currentShift.nextShiftFloat = parseFloat(nextShiftFloat) || 0;
            currentShift.closeNotes = (notes || '').trim();
            currentShift.status = 'closed';

            // أرشفة الوردية في سجل الورديات
            this.data.shifts.unshift(JSON.parse(JSON.stringify(currentShift)));
            this.data.currentShift = null;

            this.logAudit(
                'تقفيل وردية',
                `تم إغلاق وردية #${currentShift.id} بجرد فعلي ${actual} ج.م (المتوقع: ${expected} ج.م، ${variance === 0 ? 'مطابقة تامة' : variance > 0 ? `زيادة +${variance} ج.م` : `عجز ${variance} ج.م`})`
            );

            this.save();
            return currentShift;
        },

        // ==================== موديول إدارة لوحة صاحب المكتبة (Admin Dashboard - Module 6 & UC-10) ====================

        // إنشاء مسابقة جديدة (FR-2.1 & UC-10)
        createCompetition: function (compData) {
            const compId = 'comp_' + Date.now().toString().slice(-4);
            const newComp = {
                id: compId,
                title: compData.title.trim(),
                category: compData.category.trim() || 'جهات حكومية',
                active: compData.active !== undefined ? compData.active : true,
                badgeColor: compData.badgeColor || 'blue',
                stages: compData.stages || [
                    { id: 1, name: 'سحب الملف وتسجيل الحساب المبدئي', price: 150, papers: ['صورة البطاقة الشخصية', 'شهادة الميلاد'] }
                ]
            };

            this.data.competitions.unshift(newComp);
            this.logAudit('إضافة مسابقة جديدة', `أنشأ الأدمن مسابقة (${newComp.title}) بعدد ${newComp.stages.length} مراحل`);
            this.save();
            return newComp;
        },

        // تعديل مسابقة
        updateCompetition: function (compId, compData) {
            const comp = this.data.competitions.find(c => c.id === compId);
            if (!comp) throw new Error('المسابقة غير موجودة');

            if (compData.title) comp.title = compData.title.trim();
            if (compData.category) comp.category = compData.category.trim();
            if (compData.active !== undefined) comp.active = compData.active;
            if (compData.stages) comp.stages = compData.stages;

            this.logAudit('تعديل مسابقة', `قام الأدمن بتحديث بيانات مسابقة (${comp.title})`);
            this.save();
            return comp;
        },

        // حذف مسابقة
        deleteCompetition: function (compId) {
            const idx = this.data.competitions.findIndex(c => c.id === compId);
            if (idx > -1) {
                const deleted = this.data.competitions.splice(idx, 1);
                this.logAudit('حذف مسابقة', `قام الأدمن بحذف مسابقة (${deleted[0]?.title})`);
                this.save();
            }
        },

        // إضافة صنف للمخزن (FR-6.1)
        createProduct: function (prodData) {
            const pId = 'p_' + Date.now().toString().slice(-5);
            const isService = !!prodData.isService;
            const newProd = {
                id: pId,
                code: (prodData.code || '').trim(),
                barcode: (prodData.barcode || '').trim(),
                name: prodData.name.trim(),
                type: isService ? 'service' : 'item',
                category: prodData.category || 'stationery',
                buyPrice: parseFloat(prodData.buyPrice) || 0,
                sellPrice: parseFloat(prodData.sellPrice) || 0,
                stock: isService ? 9999 : (parseInt(prodData.stock) || 0),
                minStock: parseInt(prodData.minStock) || 10,
                isService: isService
            };

            this.data.products.push(newProd);
            this.logAudit('إضافة صنف للمخزن', `أضاف الأدمن الصنف (${newProd.name}) بسعر شراء ${newProd.buyPrice} ج.م وسعر بيع ${newProd.sellPrice} ج.م`);
            this.save();
            return newProd;
        },

        // تعديل صنف بالمخزن (FR-6.1)
        updateProduct: function (prodId, prodData) {
            const prod = this.data.products.find(p => p.id === prodId);
            if (!prod) throw new Error('الصنف غير موجود');

            if (prodData.name) prod.name = prodData.name.trim();
            if (prodData.code !== undefined) prod.code = prodData.code.trim();
            if (prodData.barcode !== undefined) prod.barcode = prodData.barcode.trim();
            if (prodData.buyPrice !== undefined) prod.buyPrice = parseFloat(prodData.buyPrice) || 0;
            if (prodData.sellPrice !== undefined) prod.sellPrice = parseFloat(prodData.sellPrice) || 0;
            if (prodData.stock !== undefined && !prod.isService) prod.stock = parseInt(prodData.stock) || 0;
            if (prodData.minStock !== undefined) prod.minStock = parseInt(prodData.minStock) || 10;

            this.logAudit('تعديل صنف', `حدّث الأدمن بيانات (${prod.name}) في المخزن`);
            this.save();
            return prod;
        },

        // حذف صنف
        deleteProduct: function (prodId) {
            const idx = this.data.products.findIndex(p => p.id === prodId);
            if (idx > -1) {
                const deleted = this.data.products.splice(idx, 1);
                this.logAudit('حذف صنف من المخزن', `حذف الأدمن الصنف (${deleted[0]?.name})`);
                this.save();
            }
        },

        // تحديث إعدادات المكتبة (FR-6.2)
        updateSettings: function (newSettings) {
            this.data.settings = Object.assign(this.data.settings || {}, newSettings);
            this.logAudit('تحديث الإعدادات العامة', 'قام الأدمن بتحديث إعدادات أسعار الـ CV والمحافظ الرقمية وسياسة الاحتفاظ');
            this.save();
            return this.data.settings;
        },

        // مسح المرفقات القديمة للطلبات المكتملة (FR-2.5, FR-6.2)
        purgeOldAttachments: function () {
            let purgedCount = 0;
            this.data.applications.forEach(app => {
                if (app.status === 'مكتمل' && app.attachments && app.attachments.length > 0) {
                    purgedCount += app.attachments.length;
                    app.attachments = [];
                }
            });

            this.logAudit('تطهير المرفقات القديمة', `قام الأدمن بحذف وتفريغ ${purgedCount} ملف ومرفق قديم للطلبات المكتملة`);
            this.save();
            return purgedCount;
        },

        // حساب تقرير صافي الأرباح التفصيلي (FR-6.3 & UC-10)
        getFinancialAnalytics: function () {
            const sales = this.data.sales || [];
            const apps = this.data.applications || [];
            const cvs = this.data.cvOrders || [];
            const expenses = this.data.expenses || [];
            const remittances = this.data.fawryRemittances || [];
            const products = this.data.products || [];

            // 1. أرباح الأدوات المكتبية = سعر البيع - سعر الشراء - الخصومات
            let stationeryProfit = 0;
            let printServicesRevenue = 0;
            let totalSalesDiscounts = 0;
            sales.forEach(sale => {
                totalSalesDiscounts += (sale.discount || 0);
                (sale.items || []).forEach(item => {
                    const prod = products.find(p => p.id === item.id);
                    if (prod) {
                        if (prod.isService) {
                            printServicesRevenue += item.total;
                        } else {
                            const cost = (prod.buyPrice || 0) * (item.qty || 1);
                            stationeryProfit += (item.total - cost);
                        }
                    }
                });
            });
            // 1. أرباح المبيعات والخدمات (بعد خصم التخفيضات الممنوحة على الفواتير)
            let totalSalesAndPrintRevenue = stationeryProfit + printServicesRevenue;
            let netSalesAndPrintProfit = Math.max(0, totalSalesAndPrintRevenue - totalSalesDiscounts);

            // 2. صافي أتعاب التقديمات = إجمالي المحصل التراكمي من كل المراحل - توريدات فوري الحكومية
            let totalAppsCollected = apps.reduce((sum, a) => sum + (a.totalPaidHistory !== undefined ? a.totalPaidHistory : (a.paidAmount || 0)), 0);
            let totalFawryRemitted = remittances.reduce((sum, r) => sum + (r.amount || 0), 0);
            let netAppsProfit = Math.max(0, totalAppsCollected - totalFawryRemitted);

            // 3. إيرادات طلبات الـ CV (باستثناء الطلبات التي ما زالت قيد المراجعة ولم تُعتمد)
            let totalCvRevenue = cvs.filter(c => c.status !== 'قيد المراجعة').reduce((sum, c) => sum + (c.depositPaid || 0), 0);

            // 4. إجمالي المصروفات
            let totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

            // صافي الربح الحقيقي الشامل
            let netTotalProfit = (netSalesAndPrintProfit + netAppsProfit + totalCvRevenue) - totalExpenses;

            // إجمالي الديون في السوق (الآجل)
            let totalMarketDebt = (this.data.clients || []).reduce((sum, c) => sum + (c.totalDebt || 0), 0);

            return {
                stationeryProfit,
                printServicesRevenue,
                totalSalesDiscounts,
                totalAppsCollected,
                totalFawryRemitted,
                netAppsProfit,
                totalCvRevenue,
                totalExpenses,
                netTotalProfit,
                totalMarketDebt
            };
        },

        // ==================== بوابة العميل الإلكترونية (Client Portal - Module 5 & UC-08) ====================

        // تحقق وتسجيل دخول العميل بالرقم القومي والتليفون (FR-5.1, UC-08)
        clientAuth: function (nationalId, phone) {
            const cleanNat = (nationalId || '').trim();
            const cleanPhone = (phone || '').trim();

            if (!cleanNat || cleanNat.length < 10) {
                return { success: false, error: 'يرجى إدخال الرقم القومي الصحيح' };
            }
            if (!cleanPhone || cleanPhone.length < 8) {
                return { success: false, error: 'يرجى إدخال رقم التليفون الصحيح' };
            }

            const clients = this.data.clients || [];
            
            // 1. البحث بالرقم القومي
            const matchNat = clients.find(c => c.nationalId === cleanNat);
            if (matchNat) {
                // التحقق من تطابق رقم التليفون (حالة استثنائية لحماية الخصوصية UC-08)
                if (matchNat.phone && matchNat.phone !== cleanPhone) {
                    return {
                        success: false,
                        error: 'عفواً، رقم التليفون غير مطابق للرقم القومي المسجل لدينا. يرجى مراجعة المكتبة لتحديث بياناتك.'
                    };
                }
                return {
                    success: true,
                    client: matchNat,
                    isNew: false,
                    nationalId: matchNat.nationalId || cleanNat,
                    phone: matchNat.phone || cleanPhone
                };
            }

            // 2. فحص هل رقم التليفون مسجل برقم قومي آخر
            const matchPhone = clients.find(c => c.phone === cleanPhone);
            if (matchPhone && matchPhone.nationalId && matchPhone.nationalId !== cleanNat) {
                return {
                    success: false,
                    error: 'عفواً، هذا الرقم القومي لا يطابق رقم التليفون المسجل.'
                };
            }

            // 3. عميل جديد تماماً لأول مرة
            return {
                success: true,
                isNew: true,
                nationalId: cleanNat,
                phone: cleanPhone
            };
        },

        // تقديم العميل للمرحلة التالية من بوابته (FR-5.2)
        clientSubmitNextStage: function (appId, stageId, paymentMethod, attachments, transactionProof) {
            const app = this.data.applications.find(a => a.id === appId);
            if (!app) throw new Error('الطلب غير موجود');

            const comp = (this.data.competitions || []).find(c => c.id === app.competitionId);
            const targetStage = comp ? comp.stages.find(s => s.id === stageId || s.id === parseInt(stageId)) : null;

            if (targetStage) {
                app.currentStageId = targetStage.id;
                app.currentStageName = targetStage.name;
                app.stagePrice = parseFloat(targetStage.price) || 0;
            }

            const isOnline = paymentMethod === 'فودافون كاش' || paymentMethod === 'إنستا باي' || paymentMethod === 'تحويل إلكتروني';
            const stagePrice = app.stagePrice || 0;
            const paid = isOnline ? stagePrice : 0;
            app.paidAmount = paid;
            app.remainingDebt = isOnline ? 0 : stagePrice;

            app.status = isOnline ? 'قيد مراجعة الدفع' : 'بانتظار الحضور للدفع بالمكتبة';
            app.paymentMethod = paymentMethod || (isOnline ? 'فودافون كاش' : 'كاش');
            app.lastMessage = isOnline 
                ? 'تم استلام أوراق وسكرين شوت تحويل المرحلة التالية، وجاري المراجعة من قِبل الموظف'
                : 'تم تسجيل رغبتك بالانتقال للمرحلة التالية، يرجى التوجه لمقر المكتبة لسداد الرسوم والبدء';

            if (attachments && attachments.length > 0) {
                app.attachments = (app.attachments || []).concat(attachments);
            }
            if (transactionProof) {
                app.attachments.push({
                    name: 'إيصال_تحويل_المرحلة_التالية.jpg',
                    url: transactionProof,
                    uploadedAt: new Date().toLocaleDateString('ar-EG')
                });
            }

            this.logAudit('تقديم مرحلة من بوابة العميل', `قام العميل ${app.clientName} برفع أوراق المرحلة (${app.currentStageName}) لطلب #${app.id}`);
            this.save();
            return app;
        },

        // حذف مرفق من طلب تقديم (FR-2.5)
        deleteApplicationAttachment: function (appId, attachIndex) {
            const app = this.data.applications.find(a => a.id === appId);
            if (!app || !app.attachments) return;

            const deleted = app.attachments.splice(attachIndex, 1);
            this.logAudit('حذف مرفق', `تم حذف المرفق (${deleted[0]?.name || ''}) من طلب #${appId} حفاظاً على الخصوصية والمساحة`);
            this.save();
            return app;
        },

        // تنسيق المبالغ المالية
        formatMoney: function (amount) {
            const num = parseFloat(amount) || 0;
            return num.toLocaleString('ar-EG', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' ج.م';
        },

        // اشتراك لمتابعة التغييرات (Reactivity)
        subscribe: function (listener) {
            this.listeners.push(listener);
        },

        notify: function () {
            this.listeners.forEach(cb => {
                try { cb(this.data); } catch (e) { console.error('خطأ في استدعاء listener:', e); }
            });
        }
    };

    // تهيئة المتجر تلقائياً
    Store.init();
    window.App.Store = Store;
})();
