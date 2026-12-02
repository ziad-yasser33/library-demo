/**
 * store.js - قاعدة البيانات التجريبية المشتركة (Mock Database & State Management)
 * نظام إدارة مكتبة التقديمات والتصوير والخدمات الطلابية
 */

(function () {
    const STORAGE_KEY = 'library_demo_db_v1';
    const BACKUP_STORAGE_KEY = 'library_demo_db_v1_backup';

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
                email: 'mahmoud@example.com',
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
                email: 'ebrahim@example.com',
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
                email: 'mahmoud@example.com',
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
                email: 'tarek@example.com',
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

    const Security = {
        escapeHtml: function (value) {
            return String(value == null ? '' : value)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        safeIdentifier: function (value) {
            const identifier = String(value == null ? '' : value);
            return /^[A-Za-z0-9_-]+$/.test(identifier) ? identifier : '';
        },

        safeUrl: function (url, fallback = '') {
            const isSafe = value => {
                const candidate = String(value == null ? '' : value).trim();
                if (!candidate || /[\u0000-\u001f\u007f]/.test(candidate)) return false;
                if (/^https?:\/\//i.test(candidate)) return true;
                if (/^data:image\/(?:jpeg|jpg|png|webp|gif|avif|bmp);/i.test(candidate)) return true;
                if (/^(?:javascript|vbscript|data|blob):/i.test(candidate)) return false;
                if (/^[a-z][a-z0-9+.-]*:/i.test(candidate)) return false;
                if (/^(?:\/\/|\\\\)/.test(candidate) || candidate.includes('\\')) return false;
                return true;
            };

            const candidate = String(url == null ? '' : url).trim();
            if (isSafe(candidate)) return candidate;
            const safeFallback = String(fallback == null ? '' : fallback).trim();
            return isSafe(safeFallback) ? safeFallback : '';
        },

        validateFile: function (file, { maxBytes = 5 * 1024 * 1024, allowPdf = true } = {}) {
            if (!file) return { ok: false, error: 'اختر ملفاً أولاً', isImage: false, isPdf: false };
            const isImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(String(file.type || '').toLowerCase());
            const isPdf = allowPdf && String(file.type || '').toLowerCase() === 'application/pdf';
            if (!isImage && !isPdf) {
                return { ok: false, error: 'نوع الملف غير مدعوم. ارفع صورة JPG أو PNG أو WEBP أو GIF أو ملف PDF', isImage: false, isPdf: false };
            }
            if (!Number.isFinite(Number(file.size)) || Number(file.size) <= 0 || Number(file.size) > maxBytes) {
                return { ok: false, error: `حجم الملف يجب ألا يتجاوز ${(maxBytes / (1024 * 1024)).toFixed(0)} ميجابايت`, isImage, isPdf };
            }
            return { ok: true, error: '', isImage, isPdf };
        },

        fileToStorableUrl: function (file, fallbackUrl = '') {
            const fallback = this.safeUrl(fallbackUrl, '');
            const validation = this.validateFile(file);
            if (!validation.ok || validation.isPdf) return Promise.resolve(fallback);

            return new Promise(resolve => {
                try {
                    const reader = new FileReader();
                    reader.onerror = () => resolve(fallback);
                    reader.onload = () => {
                        try {
                            const image = new Image();
                            image.onerror = () => resolve(fallback);
                            image.onload = () => {
                                try {
                                    const encode = (maxWidth, quality) => {
                                        const scale = Math.min(1, maxWidth / image.naturalWidth);
                                        const canvas = document.createElement('canvas');
                                        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
                                        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
                                        const context = canvas.getContext('2d');
                                        if (!context) return '';
                                        context.drawImage(image, 0, 0, canvas.width, canvas.height);
                                        return canvas.toDataURL('image/jpeg', quality);
                                    };

                                    let dataUrl = encode(800, 0.72);
                                    if (dataUrl && dataUrl.length > 220 * 1024) dataUrl = encode(500, 0.55);
                                    resolve(dataUrl && dataUrl.length <= 220 * 1024
                                        ? this.safeUrl(dataUrl, fallback)
                                        : fallback);
                                } catch (error) {
                                    resolve(fallback);
                                }
                            };
                            image.src = String(reader.result || '');
                        } catch (error) {
                            resolve(fallback);
                        }
                    };
                    reader.readAsDataURL(file);
                } catch (error) {
                    resolve(fallback);
                }
            });
        }
    };

    window.App.Security = Security;

    const Search = {
        normalize: function (text) {
            const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
            const persianDigits = '۰۱۲۳۴۵۶۷۸۹';

            return String(text == null ? '' : text)
                .replace(/[٠-٩۰-۹]/g, digit => {
                    const index = arabicDigits.indexOf(digit);
                    return String(index >= 0 ? index : persianDigits.indexOf(digit));
                })
                .toLowerCase()
                .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
                .replace(/[أإآٱ]/g, 'ا')
                .replace(/ة/g, 'ه')
                .replace(/ى/g, 'ي')
                .replace(/ؤ/g, 'و')
                .replace(/ئ/g, 'ي')
                .replace(/\s+/g, ' ')
                .trim();
        },

        levenshtein: function (a, b) {
            const left = String(a || '');
            const right = String(b || '');
            if (left === right) return 0;
            if (!left.length) return right.length;
            if (!right.length) return left.length;

            const distances = Array.from(
                { length: left.length + 1 },
                () => Array(right.length + 1).fill(0)
            );
            for (let leftIndex = 0; leftIndex <= left.length; leftIndex++) {
                distances[leftIndex][0] = leftIndex;
            }
            for (let rightIndex = 0; rightIndex <= right.length; rightIndex++) {
                distances[0][rightIndex] = rightIndex;
            }

            for (let leftIndex = 1; leftIndex <= left.length; leftIndex++) {
                for (let rightIndex = 1; rightIndex <= right.length; rightIndex++) {
                    const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
                    distances[leftIndex][rightIndex] = Math.min(
                        distances[leftIndex - 1][rightIndex] + 1,
                        distances[leftIndex][rightIndex - 1] + 1,
                        distances[leftIndex - 1][rightIndex - 1] + substitutionCost
                    );

                    if (leftIndex > 1 && rightIndex > 1 &&
                        left[leftIndex - 1] === right[rightIndex - 2] &&
                        left[leftIndex - 2] === right[rightIndex - 1]) {
                        distances[leftIndex][rightIndex] = Math.min(
                            distances[leftIndex][rightIndex],
                            distances[leftIndex - 2][rightIndex - 2] + 1
                        );
                    }
                }
            }
            return distances[left.length][right.length];
        },

        isWordSubsequence: function (token, word) {
            const normalizedToken = String(token || '');
            const normalizedWord = String(word || '');
            if (!normalizedToken) return true;

            let tokenIndex = 0;
            for (const character of normalizedWord) {
                if (character === normalizedToken[tokenIndex]) tokenIndex++;
                if (tokenIndex === normalizedToken.length) return true;
            }
            return false;
        },

        scoreMatch: function (query, fields) {
            const normalizedQuery = this.normalize(query);
            if (!normalizedQuery) return 1;

            const tokens = normalizedQuery.split(' ').filter(Boolean);
            const normalizedFields = (Array.isArray(fields) ? fields : [fields])
                .map(field => this.normalize(field))
                .filter(Boolean);
            if (!normalizedFields.length) return 0;

            let totalScore = 0;
            for (const token of tokens) {
                let bestScore = 0;
                normalizedFields.forEach((field, fieldIndex) => {
                    if (field === normalizedQuery) {
                        bestScore = Math.max(bestScore, fieldIndex < 2 ? 1200 : 950);
                        return;
                    }
                    if (field === token) {
                        bestScore = Math.max(bestScore, fieldIndex < 2 ? 1100 : 800);
                        return;
                    }
                    if (field.startsWith(token)) {
                        bestScore = Math.max(bestScore, 700);
                        return;
                    }

                    const words = field.split(/[\s()\[\]\-_\/،,]+/).filter(Boolean);
                    if (words.some(word => word.startsWith(token))) {
                        bestScore = Math.max(bestScore, 650);
                        return;
                    }
                    if (field.includes(token)) {
                        bestScore = Math.max(bestScore, 450);
                        return;
                    }
                    if (field.replace(/\s/g, '').includes(token.replace(/\s/g, ''))) {
                        bestScore = Math.max(bestScore, 425);
                        return;
                    }

                    const isNumericToken = /^\d+$/.test(token);
                    if (isNumericToken) return;

                    const hasSubsequenceMatch = words.some(word => {
                        if (token.length === 2) {
                            return word[0] === token[0] && word.length <= 5 && this.isWordSubsequence(token, word);
                        }
                        return token.length >= 3 && this.isWordSubsequence(token, word);
                    });
                    if (hasSubsequenceMatch) {
                        bestScore = Math.max(bestScore, 300);
                        return;
                    }

                    const maxDistance = token.length >= 7 ? 2 : (token.length >= 3 ? 1 : 0);
                    const fuzzyWords = token.length === 3
                        ? words.filter(word => word.length >= 3 && word.length <= 5)
                        : words;
                    if (maxDistance && fuzzyWords.some(word => this.levenshtein(token, word) <= maxDistance)) {
                        bestScore = Math.max(bestScore, 200);
                    }
                });

                if (!bestScore) return 0;
                totalScore += bestScore;
            }
            return totalScore;
        },

        filterAndSort: function (items, query, getFieldsFn) {
            const list = Array.isArray(items) ? items : [];
            if (!this.normalize(query)) return list;

            return list.map((item, index) => ({
                item,
                index,
                score: this.scoreMatch(query, typeof getFieldsFn === 'function' ? getFieldsFn(item) : [])
            }))
                .filter(result => result.score > 0)
                .sort((a, b) => b.score - a.score || a.index - b.index)
                .map(result => result.item);
        }
    };

    window.App.Search = Search;

    const Store = {
        data: null,
        listeners: [],
        clientOtps: {},

        assertValidNumber: function (value, { min = 0, max = 1000000, label = 'القيمة' } = {}) {
            const number = Number(value);
            if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '') || !Number.isFinite(number) || number < min || number > max) {
                throw new Error(`${label} يجب أن تكون بين ${min} و${max}`);
            }
            return number;
        },

        getLocalIsoDate: function (dateObj = new Date()) {
            const date = dateObj instanceof Date ? dateObj : new Date(dateObj);
            if (!Number.isFinite(date.getTime())) return '';
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        },

        extractIsoDate: function (record) {
            if (!record || typeof record !== 'object') return '';
            if (typeof record.isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.isoDate)) return record.isoDate;
            const raw = record.timestamp || record.createdAt || record.date || '';
            const normalized = window.App.Search.normalize(raw).replace(/[\u200e\u200f]/g, '');
            let match = normalized.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (match) return `${match[1]}-${String(match[2]).padStart(2, '0')}-${String(match[3]).padStart(2, '0')}`;
            match = normalized.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
            if (match) return `${match[3]}-${String(match[2]).padStart(2, '0')}-${String(match[1]).padStart(2, '0')}`;
            return '';
        },

        init: function () {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                try {
                    this.data = JSON.parse(raw);
                    if (!this.data || typeof this.data !== 'object' || Array.isArray(this.data)) {
                        throw new Error('بيانات التخزين الأساسية غير صالحة');
                    }
                    // التحقق من اكتمال الجداول
                    for (let key in initialData) {
                        if (!(key in this.data)) {
                            this.data[key] = initialData[key];
                        }
                    }

                    // Backfill email addresses for seeded demo records already saved in localStorage.
                    let seededEmailsUpdated = false;
                    ['clients', 'applications', 'cvOrders'].forEach(tableName => {
                        const currentRecords = this.data[tableName] || [];
                        const seedRecords = initialData[tableName] || [];
                        currentRecords.forEach(record => {
                            const seedRecord = seedRecords.find(seed => seed.id === record.id);
                            if (seedRecord && seedRecord.email && !record.email) {
                                record.email = seedRecord.email;
                                seededEmailsUpdated = true;
                            }
                        });
                    });
                    if (seededEmailsUpdated) this.save();
                } catch (e) {
                    console.error('فشل قراءة البيانات من localStorage، جاري استعادة البيانات الافتراضية:', e);
                    const backupRaw = localStorage.getItem(BACKUP_STORAGE_KEY);
                    try {
                        const backupData = backupRaw ? JSON.parse(backupRaw) : null;
                        this.data = backupData && typeof backupData === 'object' && !Array.isArray(backupData)
                            ? backupData
                            : JSON.parse(JSON.stringify(initialData));
                    } catch (backupError) {
                        this.data = JSON.parse(JSON.stringify(initialData));
                    }
                    for (const key in initialData) {
                        if (!(key in this.data)) this.data[key] = JSON.parse(JSON.stringify(initialData[key]));
                    }
                    this.save();
                }
            } else {
                this.data = JSON.parse(JSON.stringify(initialData));
                this.save();
            }
        },

        save: function () {
            try {
                const serialized = JSON.stringify(this.data);
                localStorage.setItem(STORAGE_KEY, serialized);
                try {
                    localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
                } catch (backupError) {
                    console.warn('تعذر حفظ النسخة الاحتياطية من البيانات:', backupError);
                }
                this.notify();
            } catch (e) {
                console.error('فشل حفظ البيانات:', e);
            }
        },

        reset: function () {
            this.data = JSON.parse(JSON.stringify(initialData));
            localStorage.removeItem(BACKUP_STORAGE_KEY);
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
                timestamp: timeStr,
                isoDate: this.getLocalIsoDate()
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
            if (user && user.active !== false) {
                this.data.currentUser = user;
                this.logAudit('تسجيل دخول', `قام ${user.name} بالدخول للنظام`);
                this.save();
                return user;
            }
            return null;
        },

        createUser: function ({ name, username, role = 'employee', pin, phone = '' }) {
            const cleanName = String(name || '').trim();
            const cleanUsername = String(username || '').trim().toLowerCase();
            const cleanPhone = String(phone || '').trim();
            if (!cleanName) throw new Error('اسم الموظف مطلوب');
            if (!/^[a-z0-9_.]{3,24}$/.test(cleanUsername)) throw new Error('اسم المستخدم يجب أن يتكون من 3 إلى 24 حرفاً إنجليزياً صغيراً أو رقماً أو _ أو .');
            if ((this.data.users || []).some(user => String(user.username || '').toLowerCase() === cleanUsername)) throw new Error('اسم المستخدم مستخدم بالفعل');
            if (!['admin', 'employee'].includes(role)) throw new Error('صلاحية المستخدم غير صالحة');
            if (!/^\d{4,8}$/.test(String(pin || ''))) throw new Error('رقم PIN يجب أن يتكون من 4 إلى 8 أرقام');
            const user = {
                id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                name: cleanName,
                username: cleanUsername,
                role,
                pin: String(pin),
                phone: cleanPhone,
                active: true
            };
            this.data.users = this.data.users || [];
            this.data.users.push(user);
            this.logAudit('إضافة مستخدم', `تمت إضافة المستخدم ${user.name} (${user.username}) بصلاحية ${role === 'admin' ? 'أدمن' : 'موظف'}`);
            this.save();
            return user;
        },

        updateUser: function (userId, { name, role, phone, pin, active } = {}) {
            const user = (this.data.users || []).find(item => item.id === userId);
            if (!user) throw new Error('حساب المستخدم غير موجود');
            const nextRole = role === undefined ? user.role : role;
            const nextActive = active === undefined ? user.active !== false : Boolean(active);
            if (!['admin', 'employee'].includes(nextRole)) throw new Error('صلاحية المستخدم غير صالحة');
            const currentUser = this.data.currentUser;
            if (currentUser && currentUser.id === userId && (nextActive === false || (user.role === 'admin' && nextRole !== 'admin'))) {
                throw new Error('لا يمكن للأدمن المسجل إيقاف حسابه أو تخفيض صلاحيته');
            }
            const activeAdmins = (this.data.users || []).filter(item => item.role === 'admin' && item.active !== false).length;
            if (user.role === 'admin' && user.active !== false && (nextActive === false || nextRole !== 'admin') && activeAdmins <= 1) {
                throw new Error('لا يمكن إيقاف أو تخفيض صلاحية آخر أدمن نشط');
            }
            if (name !== undefined) {
                const cleanName = String(name || '').trim();
                if (!cleanName) throw new Error('اسم الموظف مطلوب');
                user.name = cleanName;
            }
            if (phone !== undefined) user.phone = String(phone || '').trim();
            if (pin !== undefined && String(pin).trim() !== '') {
                if (!/^\d{4,8}$/.test(String(pin).trim())) throw new Error('رقم PIN يجب أن يتكون من 4 إلى 8 أرقام');
                user.pin = String(pin).trim();
            }
            user.role = nextRole;
            user.active = nextActive;
            if (currentUser && currentUser.id === userId) {
                currentUser.name = user.name;
                currentUser.phone = user.phone;
            }
            this.logAudit('تحديث حساب موظف', `تم تحديث حساب المستخدم ${user.name} (${user.username})؛ الصلاحية ${user.role === 'admin' ? 'أدمن' : 'موظف'}، والحالة ${user.active === false ? 'موقوف' : 'نشط'}`);
            this.save();
            return user;
        },

        // تسجيل الخروج
        logoutUser: function () {
            if (this.data.currentUser) {
                this.logAudit('تسجيل خروج', `قام ${this.data.currentUser.name} بالخروج من النظام`);
                this.data.currentUser = null;
                this.save();
            }
        },

        recordShiftMovement: function ({ type, label, method, cashDelta = 0, walletDelta = 0, refId = '' }) {
            const currentShift = this.data.currentShift;
            if (!currentShift || currentShift.status !== 'open') return null;
            currentShift.ledger = currentShift.ledger || [];

            const now = new Date();
            const timestamp = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const movement = {
                id: `mov_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                timestamp,
                type: String(type || ''),
                label: String(label || ''),
                method: String(method || ''),
                cashDelta: Number(cashDelta) || 0,
                walletDelta: Number(walletDelta) || 0,
                refId: String(refId || ''),
                user: this.data.currentUser?.name || 'النظام'
            };
            currentShift.ledger.unshift(movement);
            return movement;
        },

        // فتح وردية جديدة
        openShift: function (shiftType, startFloat) {
            const currentUser = this.data.currentUser;
            if (!currentUser) throw new Error('لا يوجد مستخدم مسجل للدخول');
            if (this.data.currentShift) throw new Error('توجد وردية مفتوحة بالفعل');
            const validatedStartFloat = this.assertValidNumber(startFloat, { label: 'عهدة بداية الوردية' });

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
                startFloat: validatedStartFloat,
                cashSales: 0,
                applicationsCash: 0,
                fawryRemittanceTotal: 0,
                expensesTotal: 0,
                walletsTotal: 0,
                expectedCash: validatedStartFloat,
                ledger: [],
                actualCash: null,
                variance: 0,
                status: 'open'
            };

            this.data.currentShift = newShift;
            this.recordShiftMovement({
                type: 'opening_float',
                label: 'عهدة بداية الوردية',
                method: 'كاش',
                cashDelta: validatedStartFloat,
                refId: shiftId
            });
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

            const items = Array.isArray(saleData?.items) ? saleData.items : [];
            if (items.length === 0) throw new Error('لا يمكن تسجيل فاتورة بدون أصناف');
            const validatedItems = items.map(item => {
                const qty = this.assertValidNumber(item.qty, { min: 1, max: 10000, label: 'الكمية' });
                if (!Number.isInteger(qty)) throw new Error('يجب أن تكون الكمية عدداً صحيحاً بين 1 و10000');
                const unitPrice = this.assertValidNumber(item.unitPrice, { label: 'سعر الوحدة' });
                const lineTotal = this.assertValidNumber(item.total, { label: 'إجمالي الصنف' });
                const product = this.data.products.find(entry => entry.id === item.id);
                if (!product) throw new Error('أحد الأصناف لم يعد موجوداً في المخزن');
                if (!product.isService && Math.abs(lineTotal - qty * unitPrice) > 0.001) {
                    throw new Error('إجمالي الصنف لا يطابق الكمية مضروبة في سعر الوحدة');
                }
                if (!product.isService && qty > (Number(product.stock) || 0)) {
                    throw new Error(`المخزون غير كافٍ للصنف ${product.name}`);
                }
                return { item, product, qty, unitPrice, lineTotal };
            });
            const subtotal = validatedItems.reduce((sum, entry) => sum + entry.lineTotal, 0);
            this.assertValidNumber(subtotal, { label: 'الإجمالي قبل الخصم' });
            const discount = this.assertValidNumber(saleData.discount, { max: subtotal, label: 'الخصم' });
            const total = subtotal - discount;
            const submittedTotal = this.assertValidNumber(saleData.total, { label: 'إجمالي الفاتورة' });
            if (Math.abs(submittedTotal - total) > 0.001) throw new Error('إجمالي الفاتورة لا يطابق مجموع الأصناف بعد الخصم');
            const paidAmount = this.assertValidNumber(saleData.paidAmount, { max: total, label: 'المبلغ المدفوع' });
            const remainingDebt = Math.max(0, total - paidAmount);
            const saleItems = validatedItems.map(({ item, product, qty, unitPrice, lineTotal }) => ({
                id: item.id,
                name: item.name,
                qty,
                unitPrice,
                total: lineTotal,
                isService: !!product.isService
            }));

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const saleId = 'INV-' + Date.now().toString().slice(-6);

            const sale = {
                id: saleId,
                shiftId: currentShift.id,
                cashierId: currentUser.id,
                cashierName: currentUser.name,
                items: saleItems,
                subtotal,
                discount,
                total,
                paymentMethod: saleData.paymentMethod || 'كاش',
                paidAmount,
                remainingDebt,
                clientId: saleData.clientId || null,
                clientName: saleData.clientName || null,
                timestamp: timeStr,
                isoDate: this.getLocalIsoDate()
            };

            // 1. خصم كمية الأدوات المكتبية من المخزن (تجاهل خدمات التصوير والطباعة الورقية - FR-1.3)
            validatedItems.forEach(({ product, qty }) => {
                if (!product.isService) product.stock -= qty;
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

            if (sale.paidAmount > 0) {
                const isWalletPayment = sale.paymentMethod === 'فودافون كاش' || sale.paymentMethod === 'إنستا باي';
                this.recordShiftMovement({
                    type: 'sale',
                    label: `بيع POS - فاتورة #${sale.id}`,
                    method: sale.paymentMethod,
                    cashDelta: isWalletPayment ? 0 : sale.paidAmount,
                    walletDelta: isWalletPayment ? sale.paidAmount : 0,
                    refId: sale.id
                });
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

        // إلغاء فاتورة من الوردية المفتوحة مع عكس المخزون والحسابات المالية
        voidSale: function (saleId) {
            const currentUser = this.data.currentUser;
            const currentShift = this.data.currentShift;
            if (!currentUser) throw new Error('يجب تسجيل الدخول أولاً');
            if (!currentShift || currentShift.status !== 'open') throw new Error('لا توجد وردية مفتوحة');

            const sale = (this.data.sales || []).find(item => item.id === saleId);
            if (!sale || sale.shiftId !== currentShift.id) {
                throw new Error('يمكن إلغاء فواتير الوردية المفتوحة الحالية فقط');
            }
            if (sale.voided === true) throw new Error('تم إلغاء هذه الفاتورة مسبقاً');

            sale.voided = true;
            sale.voidedAt = new Date().toLocaleString('ar-EG');
            sale.voidedBy = currentUser.name;

            (sale.items || []).forEach(item => {
                const product = (this.data.products || []).find(entry => entry.id === item.id);
                if (!product || item.isService || product.isService) return;
                product.stock = (Number(product.stock) || 0) + (Number(item.qty) || 0);
            });

            const paidAmount = Math.max(0, Number(sale.paidAmount) || 0);
            if (paidAmount > 0 && ['كاش', 'آجل', 'دفع جزئي', 'آجل / جزئي'].includes(sale.paymentMethod)) {
                currentShift.cashSales = Math.max(0, (Number(currentShift.cashSales) || 0) - paidAmount);
                currentShift.expectedCash = (Number(currentShift.expectedCash) || 0) - paidAmount;
                this.recordShiftMovement({
                    type: 'sale_void',
                    label: `إلغاء / مرتجع فاتورة #${sale.id}`,
                    method: sale.paymentMethod,
                    cashDelta: -paidAmount,
                    refId: sale.id
                });
            } else if (paidAmount > 0 && ['فودافون كاش', 'إنستا باي'].includes(sale.paymentMethod)) {
                currentShift.walletsTotal = Math.max(0, (Number(currentShift.walletsTotal) || 0) - paidAmount);
                this.recordShiftMovement({
                    type: 'sale_void',
                    label: `إلغاء / مرتجع فاتورة #${sale.id}`,
                    method: sale.paymentMethod,
                    walletDelta: -paidAmount,
                    refId: sale.id
                });
            }

            const remainingDebt = Math.max(0, Number(sale.remainingDebt) || 0);
            if (remainingDebt > 0 && sale.clientId) {
                const client = (this.data.clients || []).find(item => item.id === sale.clientId);
                if (client) client.totalDebt = Math.max(0, (Number(client.totalDebt) || 0) - remainingDebt);
            }

            this.logAudit(
                'إلغاء فاتورة (مرتجع)',
                `تم إلغاء الفاتورة #${sale.id} بقيمة ${sale.total} ج.م بواسطة ${currentUser.name}`
            );
            this.save();
            return sale;
        },

        // إنشاء عميل سريع من شاشة البيع
        createQuickClient: function (name, phone, nationalId, email) {
            const normalizedEmail = (email || '').toLowerCase().trim();
            if (normalizedEmail) {
                return this.upsertClientByEmail({ email: normalizedEmail, name, phone, nationalId });
            }

            const newClient = {
                id: 'cl_' + Date.now().toString().slice(-5),
                name: name.trim(),
                email: '',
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

        upsertClientByEmail: function ({ email, name, phone, nationalId } = {}) {
            const normalizedEmail = (email || '').toLowerCase().trim();
            if (!normalizedEmail) throw new Error('البريد الإلكتروني مطلوب');

            const clients = this.data.clients || (this.data.clients = []);
            let client = clients.find(item => (item.email || '').toLowerCase().trim() === normalizedEmail);
            if (client) {
                let changed = false;
                const incoming = {
                    name: (name || '').trim(),
                    phone: (phone || '').trim(),
                    nationalId: (nationalId || '').trim()
                };
                Object.keys(incoming).forEach(key => {
                    if (!client[key] && incoming[key]) {
                        client[key] = incoming[key];
                        changed = true;
                    }
                });
                if (changed) {
                    this.logAudit('تحديث ملف عميل بالبريد', `تم استكمال بيانات ملف العميل ${client.name || normalizedEmail}`);
                    this.save();
                }
                return client;
            }

            client = {
                id: 'cl_' + Date.now().toString().slice(-5) + Math.floor(Math.random() * 10),
                name: (name || '').trim() || 'عميل جديد',
                email: normalizedEmail,
                phone: (phone || '').trim(),
                nationalId: (nationalId || '').trim(),
                govUsername: '',
                govPasswordEncrypted: '',
                hasTrustCard: false,
                trustCardNote: '',
                totalDebt: 0,
                createdAt: new Date().toLocaleDateString('ar-EG')
            };

            clients.push(client);
            this.logAudit('إضافة عميل بالبريد', `تم إنشاء ملف عميل جديد: ${client.name} (${normalizedEmail})`);
            this.save();
            return client;
        },

        requestClientOtp: function (email) {
            const normalizedEmail = (email || '').toLowerCase().trim();
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailPattern.test(normalizedEmail)) {
                return { success: false, error: 'يرجى إدخال بريد إلكتروني صحيح' };
            }

            this.clientOtps = {};
            const code = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
            this.clientOtps[normalizedEmail] = {
                code,
                expiresAt: Date.now() + 5 * 60 * 1000,
                attempts: 0
            };

            return { success: true, email: normalizedEmail, code };
        },

        verifyClientOtp: function (email, code) {
            const normalizedEmail = (email || '').toLowerCase().trim();
            const normalizedCode = (code || '').trim();
            const pendingOtp = this.clientOtps[normalizedEmail];

            if (!pendingOtp || pendingOtp.expiresAt <= Date.now()) {
                delete this.clientOtps[normalizedEmail];
                return { success: false, error: 'انتهت صلاحية كود التحقق أو لم يتم إرساله. اطلب كوداً جديداً.' };
            }
            if (pendingOtp.code !== normalizedCode) {
                pendingOtp.attempts += 1;
                if (pendingOtp.attempts >= 5) {
                    delete this.clientOtps[normalizedEmail];
                    return {
                        success: false,
                        locked: true,
                        error: 'تم تجاوز الحد الأقصى للمحاولات (5 محاولات). يرجى طلب كود تحقق جديد.'
                    };
                }
                return { success: false, error: 'كود التحقق غير صحيح' };
            }

            delete this.clientOtps[normalizedEmail];
            const client = (this.data.clients || []).find(item => (item.email || '').toLowerCase().trim() === normalizedEmail) || null;
            return {
                success: true,
                email: normalizedEmail,
                client,
                clientId: client ? client.id : null,
                isNew: !client
            };
        },

        // إنشاء طلب تقديم جديد (FR-2.1, FR-2.3, UC-03)
        createApplication: function (appData) {
            const currentUser = this.data.currentUser;
            const currentShift = this.data.currentShift;

            const stagePrice = this.assertValidNumber(appData.stagePrice, { label: 'سعر المرحلة' });
            const paidAmount = this.assertValidNumber(appData.paidAmount, { max: stagePrice, label: 'المبلغ المدفوع' });

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            const appId = 'APP-' + new Date().getFullYear() + '-' + Math.floor(100 + Math.random() * 900);

            // التحقق من وجود العميل أو إنشائه
            const normalizedEmail = (appData.email || '').toLowerCase().trim();
            let client = normalizedEmail
                ? this.upsertClientByEmail({
                    email: normalizedEmail,
                    name: appData.clientName,
                    phone: appData.phone,
                    nationalId: appData.nationalId
                })
                : this.data.clients.find(c => c.id === appData.clientId || (appData.nationalId && c.nationalId === appData.nationalId));
            if (!client && appData.clientName) {
                client = this.createQuickClient(appData.clientName, appData.phone, appData.nationalId, normalizedEmail);
            }

            const remainingDebt = Math.max(0, stagePrice - paidAmount);

            const newApp = {
                id: appId,
                clientId: client ? client.id : null,
                clientName: client ? client.name : appData.clientName,
                email: normalizedEmail || (client ? (client.email || '').toLowerCase().trim() : ''),
                nationalId: client ? client.nationalId : appData.nationalId,
                phone: (appData.phone || (client ? client.phone : '') || '').trim(),
                competitionId: appData.competitionId,
                competitionTitle: appData.competitionTitle,
                currentStageId: appData.stageId || 1,
                currentStageName: appData.stageName || 'المرحلة الأولى',
                status: appData.status || (paidAmount >= stagePrice ? 'جاري التنفيذ' : 'قيد مراجعة الدفع'),
                stagePrice: stagePrice,
                paidAmount: paidAmount,
                totalPaidHistory: (appData.status === 'قيد مراجعة الدفع' || (!appData.status && paidAmount < stagePrice)) ? 0 : paidAmount,
                stagePayments: (appData.status === 'قيد مراجعة الدفع' || (!appData.status && paidAmount < stagePrice)) ? [] : [
                    { stageId: appData.stageId || 1, stageName: appData.stageName || 'المرحلة الأولى', price: stagePrice, paid: paidAmount, date: timeStr, isoDate: this.getLocalIsoDate() }
                ],
                remainingDebt: remainingDebt,
                paymentMethod: appData.paymentMethod || 'كاش',
                fawryFee: 0,
                fawryDone: false,
                receivedPapersByStage: {},
                nextAppointmentDate: '',
                nextAppointmentNote: '',
                govEmail: appData.govEmail || (client ? client.govUsername : ''),
                govPassword: appData.govPassword || (client ? client.govPasswordEncrypted : ''),
                lastMessage: appData.lastMessage || 'تم استلام طلب التقديم وبدء الإجراءات',
                attachments: (appData.attachments || []).map(attachment => ({
                    ...attachment,
                    name: String(attachment.name || ''),
                    url: Security.safeUrl(attachment.url, '')
                })),
                createdAt: timeStr,
                isoDate: this.getLocalIsoDate()
            };

            // إذا تم سداد كاش داخل وردية مفتوحة (فقط إذا لم يكن الطلب أونلاين بانتظار مراجعة الدفع)
            if (currentShift && currentShift.status === 'open' && paidAmount > 0 && newApp.status !== 'قيد مراجعة الدفع') {
                if (newApp.paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + paidAmount;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + paidAmount;
                    this.recordShiftMovement({
                        type: 'application_payment', label: `تحصيل تقديم - ${newApp.clientName}`,
                        method: newApp.paymentMethod, cashDelta: paidAmount, refId: appId
                    });
                } else if (newApp.paymentMethod === 'فودافون كاش' || newApp.paymentMethod === 'إنستا باي') {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + paidAmount;
                    this.recordShiftMovement({
                        type: 'application_payment', label: `تحصيل تقديم - ${newApp.clientName}`,
                        method: newApp.paymentMethod, walletDelta: paidAmount, refId: appId
                    });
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

        toggleApplicationPaper: function (appId, stageId, paperName, isReceived) {
            const app = (this.data.applications || []).find(item => item.id === appId);
            if (!app) throw new Error('طلب التقديم غير موجود');

            const stageKey = 'stage_' + Number(stageId);
            app.receivedPapersByStage = app.receivedPapersByStage || {};
            const receivedPapers = Array.isArray(app.receivedPapersByStage[stageKey])
                ? app.receivedPapersByStage[stageKey]
                : [];
            const normalizedPaperName = String(paperName || '');

            if (isReceived === true) {
                if (!receivedPapers.includes(normalizedPaperName)) receivedPapers.push(normalizedPaperName);
            } else {
                app.receivedPapersByStage[stageKey] = receivedPapers.filter(name => name !== normalizedPaperName);
            }
            if (isReceived === true) app.receivedPapersByStage[stageKey] = receivedPapers;

            this.logAudit(
                'مراجعة أوراق تقديم',
                `تم ${isReceived === true ? 'استلام' : 'إلغاء استلام'} الورقة (${normalizedPaperName}) للمرحلة ${Number(stageId)} بطلب #${app.id}`
            );
            this.save();
            return app;
        },

        updateApplicationAppointment: function (appId, appointmentDate, appointmentNote) {
            const app = (this.data.applications || []).find(item => item.id === appId);
            if (!app) throw new Error('طلب التقديم غير موجود');

            const normalizedDate = appointmentDate == null ? '' : String(appointmentDate);
            if (normalizedDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
                throw new Error('صيغة تاريخ الميعاد غير صحيحة');
            }

            app.nextAppointmentDate = normalizedDate;
            app.nextAppointmentNote = String(appointmentNote || '').trim().slice(0, 160);
            this.logAudit(
                'تحديث موعد تقديم',
                `${normalizedDate ? `تم تحديد موعد ${normalizedDate}` : 'تم مسح موعد'} للطلب #${app.id}${app.nextAppointmentNote ? ` — ${app.nextAppointmentNote}` : ''}`
            );
            this.save();
            return app;
        },

        // تحديث مرحلة التقديم (الانتقال للمرحلة التالية - FR-2.2, FR-2.3, UC-04)
        advanceApplicationStage: function (appId, nextStage, paidAmount, paymentMethod) {
            const app = this.data.applications.find(a => a.id === appId);
            if (!app) throw new Error('طلب التقديم غير موجود');

            const currentShift = this.data.currentShift;
            const stagePrice = this.assertValidNumber(nextStage?.price, { label: 'سعر المرحلة' });
            const paid = this.assertValidNumber(paidAmount, { max: stagePrice, label: 'المبلغ المدفوع' });
            const debt = Math.max(0, stagePrice - paid);
            const previousDebt = Math.max(0, parseFloat(app.remainingDebt) || 0);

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
                date: new Date().toLocaleDateString('ar-EG'),
                isoDate: this.getLocalIsoDate()
            });
            app.remainingDebt = previousDebt + debt;
            app.paymentMethod = paymentMethod || 'كاش';
            app.status = 'جاري التنفيذ';
            app.lastMessage = `تم تفعيل ${nextStage.name} وتحديث حالة الطلب`;

            // تسجيل المالية في الوردية
            if (currentShift && currentShift.status === 'open' && paid > 0) {
                if (paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + paid;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + paid;
                    this.recordShiftMovement({
                        type: 'application_stage_payment', label: `تحصيل مرحلة - ${app.clientName}`,
                        method: paymentMethod, cashDelta: paid, refId: app.id
                    });
                } else if (paymentMethod === 'فودافون كاش' || paymentMethod === 'إنستا باي') {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + paid;
                    this.recordShiftMovement({
                        type: 'application_stage_payment', label: `تحصيل مرحلة - ${app.clientName}`,
                        method: paymentMethod, walletDelta: paid, refId: app.id
                    });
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
            if (app.status !== 'قيد مراجعة الدفع') {
                throw new Error('تم تأكيد هذا الطلب مسبقاً أو ليس في حالة انتظار مراجعة الدفع');
            }

            app.status = 'جاري التنفيذ';
            app.lastMessage = 'تم تأكيد استلام التحويل من قِبل المكتبة، وجاري مراجعة الأوراق وتنفيذ المعاملة الحكومية';
            app.totalPaidHistory = (app.totalPaidHistory || 0) + (app.paidAmount || 0);
            if (!app.stagePayments) app.stagePayments = [];
            app.stagePayments.push({
                stageId: app.currentStageId,
                stageName: app.currentStageName,
                price: app.stagePrice,
                paid: app.paidAmount,
                date: new Date().toLocaleDateString('ar-EG'),
                isoDate: this.getLocalIsoDate()
            });

            const currentShift = this.data.currentShift;
            if (currentShift && currentShift.status === 'open' && app.paidAmount > 0) {
                if (app.paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + app.paidAmount;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + app.paidAmount;
                    this.recordShiftMovement({
                        type: 'application_payment_confirmed', label: `تأكيد تحصيل تقديم - ${app.clientName}`,
                        method: app.paymentMethod, cashDelta: app.paidAmount, refId: app.id
                    });
                } else {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + app.paidAmount;
                    this.recordShiftMovement({
                        type: 'application_payment_confirmed', label: `تأكيد تحصيل تقديم - ${app.clientName}`,
                        method: app.paymentMethod, walletDelta: app.paidAmount, refId: app.id
                    });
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
            const totalPrice = this.assertValidNumber(cvData.totalPrice ?? (this.data.settings?.cvPrice || 80), { label: 'سعر طلب CV' });
            const depositPaid = this.assertValidNumber(cvData.depositPaid ?? 0, { max: totalPrice, label: 'العربون المدفوع' });
            const remainingDebt = Math.max(0, totalPrice - depositPaid);
            const normalizedEmail = (cvData.email || '').toLowerCase().trim();
            const client = normalizedEmail
                ? this.upsertClientByEmail({
                    email: normalizedEmail,
                    name: cvData.clientName,
                    phone: cvData.phone,
                    nationalId: cvData.nationalId
                })
                : (cvData.clientId ? (this.data.clients || []).find(item => item.id === cvData.clientId) : null);

            const newOrder = {
                id: cvId,
                clientId: client ? client.id : (cvData.clientId || null),
                clientName: client ? client.name : cvData.clientName.trim(),
                email: normalizedEmail || (client ? (client.email || '').toLowerCase().trim() : ''),
                phone: (cvData.phone || (client ? client.phone : '') || '').trim(),
                lang: cvData.lang || 'ar',
                status: cvData.status || (depositPaid > 0 ? 'قيد المراجعة' : 'بانتظار الدفع'),
                totalPrice: totalPrice,
                depositPaid: depositPaid,
                remainingDebt: remainingDebt,
                paymentMethod: cvData.paymentMethod || 'فودافون كاش',
                transactionProof: Security.safeUrl(cvData.transactionProof, 'https://placehold.co/300x500/png?text=Receipt'),
                avatarUrl: Security.safeUrl(cvData.avatarUrl, 'https://placehold.co/200x200/png?text=Photo'),
                avatarFileName: String(cvData.avatarFileName || ''),
                data: cvData.data || {
                    title: '',
                    education: '',
                    experience: '',
                    courses: '',
                    skills: ''
                },
                createdAt: timeStr,
                isoDate: this.getLocalIsoDate()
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
            if (order.status !== 'قيد المراجعة') throw new Error('تم تأكيد دفع هذا الطلب مسبقاً');

            const currentShift = this.data.currentShift;
            order.status = 'جاري التنفيذ';

            // تسجيل الدفعة في الوردية المفتوحة
            if (currentShift && currentShift.status === 'open' && order.depositPaid > 0) {
                if (order.paymentMethod === 'كاش') {
                    currentShift.applicationsCash = (currentShift.applicationsCash || 0) + order.depositPaid;
                    currentShift.expectedCash = (currentShift.expectedCash || 0) + order.depositPaid;
                    this.recordShiftMovement({
                        type: 'cv_payment_confirmed', label: `اعتماد عربون CV - ${order.clientName}`,
                        method: order.paymentMethod, cashDelta: order.depositPaid, refId: order.id
                    });
                } else if (order.paymentMethod === 'فودافون كاش' || order.paymentMethod === 'إنستا باي') {
                    currentShift.walletsTotal = (currentShift.walletsTotal || 0) + order.depositPaid;
                    this.recordShiftMovement({
                        type: 'cv_payment_confirmed', label: `اعتماد عربون CV - ${order.clientName}`,
                        method: order.paymentMethod, walletDelta: order.depositPaid, refId: order.id
                    });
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
            if (!order) return;
            if (order.status === 'تم التسليم') return order;

            const currentShift = this.data.currentShift;
            const remaining = Math.max(0, parseFloat(order.remainingDebt) || 0);

            if (remaining > 0) {
                order.depositPaid = (parseFloat(order.depositPaid) || 0) + remaining;
            }
            order.remainingDebt = 0;
            order.status = 'تم التسليم';

            if (remaining > 0 && currentShift && currentShift.status === 'open') {
                currentShift.applicationsCash = (currentShift.applicationsCash || 0) + remaining;
                currentShift.expectedCash = (currentShift.expectedCash || 0) + remaining;
                this.recordShiftMovement({
                    type: 'cv_balance_payment', label: `تحصيل باقي CV - ${order.clientName}`,
                    method: 'كاش', cashDelta: remaining, refId: order.id
                });
            }

            this.logAudit(
                remaining > 0 ? 'تحصيل باقي CV' : 'تسليم CV مسدد بالكامل',
                remaining > 0
                    ? `تم تحصيل باقي طلب #${order.id} بمبلغ ${remaining} ج.م نقداً عند التسليم`
                    : `تم تسليم طلب CV #${order.id} بعد التأكد من سداد كامل المبلغ`
            );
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
            const amount = this.assertValidNumber(expData.amount, { min: 0.5, label: 'مبلغ المصروف' });

            const newExp = {
                id: 'exp_' + Date.now().toString().slice(-6),
                shiftId: currentShift.id,
                category: expData.category || 'نثريات',
                title: expData.title.trim(),
                amount: amount,
                user: this.data.currentUser?.name || 'الموظف',
                timestamp: timeStr,
                isoDate: this.getLocalIsoDate()
            };

            this.data.expenses.unshift(newExp);

            // خصم من رصيد الكاش المتوقع وإضافته لإجمالي المصروفات
            currentShift.expensesTotal = (currentShift.expensesTotal || 0) + amount;
            currentShift.expectedCash = (currentShift.expectedCash || 0) - amount;
            this.recordShiftMovement({
                type: 'expense', label: `${newExp.category} - ${newExp.title}`,
                method: 'كاش', cashDelta: -amount, refId: newExp.id
            });

            this.logAudit('تسجيل مصروف', `تم سحب ${amount} ج.م لبند (${newExp.category} - ${newExp.title}) من الدرج`);
            this.save();
            return newExp;
        },

        // إضافة توريد رسوم فوري مربوط بطلب تقديم (FR-4.1, UC-05)
        addFawryRemittance: function (remitData) {
            const currentShift = this.data.currentShift;
            if (!currentShift || currentShift.status !== 'open') throw new Error('لا توجد وردية مفتوحة للدرج');

            const amount = this.assertValidNumber(remitData.amount, { min: 0.5, label: 'مبلغ توريد فوري' });

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');

            const newRemittance = {
                id: 'faw_' + Date.now().toString().slice(-6),
                shiftId: currentShift.id,
                applicationId: remitData.applicationId || '',
                clientName: remitData.clientName || 'عميل فوري',
                serviceName: remitData.serviceName || 'رسوم جهات حكومية',
                amount: amount,
                timestamp: timeStr,
                isoDate: this.getLocalIsoDate()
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
            currentShift.expectedCash = (currentShift.expectedCash || 0) - amount;
            this.recordShiftMovement({
                type: 'fawry_remittance', label: newRemittance.serviceName,
                method: 'كاش', cashDelta: -amount, refId: newRemittance.id
            });

            this.logAudit('توريد فوري حكومي', `تم سداد وتوريد فوري بقيمة ${amount} ج.م لـ (${newRemittance.serviceName})`);
            this.save();
            return newRemittance;
        },

        // إغلاق وتقفيل الوردية الحالية (FR-4.3, UC-09)
        closeCurrentShift: function (actualCash, nextShiftFloat, notes) {
            const currentShift = this.data.currentShift;
            if (!currentShift || currentShift.status !== 'open') throw new Error('لا توجد وردية مفتوحة لإغلاقها');

            const actual = this.assertValidNumber(actualCash, { label: 'الجرد الفعلي' });
            const validatedNextShiftFloat = this.assertValidNumber(nextShiftFloat, { label: 'عهدة الوردية التالية' });
            const expected = currentShift.expectedCash || 0;
            const variance = actual - expected; // 0 = مطابقة، موجب = زيادة، سالب = عجز

            const now = new Date();
            const timeStr = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');

            currentShift.closedAt = timeStr;
            currentShift.actualCash = actual;
            currentShift.variance = variance;
            currentShift.nextShiftFloat = validatedNextShiftFloat;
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
            const buyPrice = this.assertValidNumber(prodData.buyPrice, { label: 'سعر الشراء' });
            const sellPrice = this.assertValidNumber(prodData.sellPrice, { label: 'سعر البيع' });
            const stock = this.assertValidNumber(isService ? 0 : (prodData.stock ?? 0), { max: 1000000, label: 'المخزون' });
            const minStock = this.assertValidNumber(prodData.minStock ?? 10, { max: 1000000, label: 'حد المخزون' });
            if (!Number.isInteger(stock) || !Number.isInteger(minStock)) throw new Error('المخزون وحده الأدنى يجب أن يكونا عددين صحيحين');
            const newProd = {
                id: pId,
                code: (prodData.code || '').trim(),
                barcode: (prodData.barcode || '').trim(),
                name: prodData.name.trim(),
                type: isService ? 'service' : 'item',
                category: prodData.category || 'stationery',
                buyPrice,
                sellPrice,
                stock: isService ? 9999 : stock,
                minStock,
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

            const buyPrice = prodData.buyPrice !== undefined ? this.assertValidNumber(prodData.buyPrice, { label: 'سعر الشراء' }) : prod.buyPrice;
            const sellPrice = prodData.sellPrice !== undefined ? this.assertValidNumber(prodData.sellPrice, { label: 'سعر البيع' }) : prod.sellPrice;
            const stock = prodData.stock !== undefined ? this.assertValidNumber(prodData.stock, { max: 1000000, label: 'المخزون' }) : prod.stock;
            const minStock = prodData.minStock !== undefined ? this.assertValidNumber(prodData.minStock, { max: 1000000, label: 'حد المخزون' }) : prod.minStock;
            if (!Number.isInteger(stock) || !Number.isInteger(minStock)) throw new Error('المخزون وحده الأدنى يجب أن يكونا عددين صحيحين');

            if (prodData.name) prod.name = prodData.name.trim();
            if (prodData.code !== undefined) prod.code = prodData.code.trim();
            if (prodData.barcode !== undefined) prod.barcode = prodData.barcode.trim();
            prod.buyPrice = buyPrice;
            prod.sellPrice = sellPrice;
            if (!prod.isService) prod.stock = stock;
            prod.minStock = minStock;

            this.logAudit('تعديل صنف', `حدّث الأدمن بيانات (${prod.name}) في المخزن`);
            this.save();
            return prod;
        },

        recordClientDebtPayment: function (clientId, amount, paymentMethod = 'كاش', note = '') {
            const client = (this.data.clients || []).find(item => item.id === clientId);
            if (!client) throw new Error('العميل غير موجود');
            const currentDebt = Number(client.totalDebt) || 0;
            if (currentDebt <= 0) throw new Error('لا توجد مديونية مستحقة على هذا العميل');
            const paid = this.assertValidNumber(amount, { min: 0.5, max: currentDebt, label: 'مبلغ التحصيل' });
            const allowedMethods = ['كاش', 'فودافون كاش', 'إنستا باي'];
            if (!allowedMethods.includes(paymentMethod)) throw new Error('طريقة التحصيل غير صالحة');

            const matchesClient = item =>
                (item.clientId && item.clientId === client.id) ||
                (client.email && item.email && String(item.email).toLowerCase().trim() === String(client.email).toLowerCase().trim()) ||
                (client.phone && item.phone === client.phone) ||
                (client.nationalId && item.nationalId === client.nationalId);
            let remainingToAllocate = paid;
            const applications = (this.data.applications || [])
                .filter(app => matchesClient(app) && (Number(app.remainingDebt) || 0) > 0)
                .slice()
                .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));

            applications.forEach(app => {
                if (remainingToAllocate <= 0) return;
                const outstanding = Math.max(0, Number(app.remainingDebt) || 0);
                const alloc = Math.min(remainingToAllocate, outstanding);
                app.paidAmount = (Number(app.paidAmount) || 0) + alloc;
                app.totalPaidHistory = (Number(app.totalPaidHistory) || 0) + alloc;
                app.remainingDebt = Math.max(0, Number((outstanding - alloc).toFixed(2)));
                if (alloc > 0) {
                    app.stagePayments = app.stagePayments || [];
                    app.stagePayments.push({
                        stageId: app.currentStageId,
                        stageName: 'سداد آجل - ' + (app.currentStageName || ''),
                        price: 0,
                        paid: alloc,
                        date: new Date().toLocaleDateString('ar-EG'),
                        isoDate: this.getLocalIsoDate()
                    });
                }
                remainingToAllocate = Math.max(0, Number((remainingToAllocate - alloc).toFixed(2)));
            });

            const sales = (this.data.sales || [])
                .filter(sale => !sale.voided && sale.clientId === client.id && (Number(sale.remainingDebt) || 0) > 0)
                .slice()
                .sort((a, b) => String(a.timestamp || '').localeCompare(String(b.timestamp || '')));
            sales.forEach(sale => {
                if (remainingToAllocate <= 0) return;
                const outstanding = Math.max(0, Number(sale.remainingDebt) || 0);
                const alloc = Math.min(remainingToAllocate, outstanding);
                sale.remainingDebt = Math.max(0, Number((outstanding - alloc).toFixed(2)));
                sale.paidAmount = (Number(sale.paidAmount) || 0) + alloc;
                remainingToAllocate = Math.max(0, Number((remainingToAllocate - alloc).toFixed(2)));
            });

            client.totalDebt = Math.max(0, Number((currentDebt - paid).toFixed(2)));
            const shift = this.data.currentShift;
            if (shift && shift.status === 'open') {
                if (paymentMethod === 'كاش') {
                    shift.applicationsCash = (Number(shift.applicationsCash) || 0) + paid;
                    shift.expectedCash = (Number(shift.expectedCash) || 0) + paid;
                    this.recordShiftMovement({ type: 'client_debt_payment', label: `تحصيل آجل - ${client.name}`, method: paymentMethod, cashDelta: paid, refId: client.id });
                } else {
                    shift.walletsTotal = (Number(shift.walletsTotal) || 0) + paid;
                    this.recordShiftMovement({ type: 'client_debt_payment', label: `تحصيل آجل - ${client.name}`, method: paymentMethod, walletDelta: paid, refId: client.id });
                }
            }

            const now = new Date();
            const timestamp = now.toLocaleDateString('ar-EG') + ' ' + now.toLocaleTimeString('ar-EG');
            client.debtPayments = client.debtPayments || [];
            client.debtPayments.unshift({
                id: `debtpay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                amount: paid,
                method: paymentMethod,
                note: String(note || '').trim().slice(0, 140),
                timestamp,
                user: this.data.currentUser?.name || 'النظام'
            });
            this.logAudit('سداد آجل عميل', `تم تحصيل ${paid} ج.م من ${client.name} بطريقة ${paymentMethod}. المتبقي ${client.totalDebt} ج.م${note ? `؛ ${String(note).trim().slice(0, 140)}` : ''}`);
            this.save();
            return { client, paid, remainingDebt: client.totalDebt };
        },

        restockProduct: function (prodId, addedQty, newBuyPrice = null, note = '') {
            const prod = (this.data.products || []).find(item => item.id === prodId);
            if (!prod) throw new Error('الصنف غير موجود');
            if (prod.isService) throw new Error('لا يمكن توريد كمية لصنف خدمي');
            const qty = this.assertValidNumber(addedQty, { min: 1, max: 100000, label: 'الكمية الموردة' });
            if (!Number.isInteger(qty)) throw new Error('الكمية الموردة يجب أن تكون عدداً صحيحاً');
            let validatedBuyPrice = null;
            if (newBuyPrice !== null && newBuyPrice !== undefined && String(newBuyPrice).trim() !== '') {
                validatedBuyPrice = this.assertValidNumber(newBuyPrice, { min: 0, max: 1000000, label: 'سعر الشراء' });
            }
            const oldStock = Number(prod.stock) || 0;
            prod.stock = oldStock + qty;
            if (validatedBuyPrice !== null) prod.buyPrice = validatedBuyPrice;
            const memo = String(note || '').trim().slice(0, 140);
            this.logAudit('توريد مخزون', `تم توريد ${prod.name}: +${qty} قطعة، الرصيد ${oldStock} ← ${prod.stock}${validatedBuyPrice !== null ? `، سعر الشراء ${validatedBuyPrice} ج.م` : ''}${memo ? `، ملاحظة: ${memo}` : ''}`);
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
        getFinancialAnalytics: function ({ fromDate = '', toDate = '' } = {}) {
            const inRange = iso => {
                if (!fromDate && !toDate) return true;
                return !!iso && (!fromDate || iso >= fromDate) && (!toDate || iso <= toDate);
            };
            const sales = (this.data.sales || []).filter(sale => !sale.voided && inRange(this.extractIsoDate(sale)));
            const apps = this.data.applications || [];
            const cvs = (this.data.cvOrders || []).filter(order => order.status !== 'قيد المراجعة' && inRange(this.extractIsoDate(order)));
            const expenses = (this.data.expenses || []).filter(expense => inRange(this.extractIsoDate(expense)));
            const remittances = (this.data.fawryRemittances || []).filter(item => inRange(this.extractIsoDate(item)));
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
            let netSalesAndPrintProfit = totalSalesAndPrintRevenue - totalSalesDiscounts;

            // 2. صافي أتعاب التقديمات = إجمالي المحصل التراكمي من كل المراحل - توريدات فوري الحكومية
            let totalAppsCollected = apps.reduce((sum, app) => {
                const stagePayments = Array.isArray(app.stagePayments) ? app.stagePayments : [];
                if (stagePayments.length) {
                    const stagePaymentsTotal = stagePayments.reduce((stageSum, payment) => stageSum + (Number(payment.paid) || 0), 0);
                    const collectedInRange = stagePayments.reduce((stageSum, payment) => {
                        const iso = this.extractIsoDate(payment) || this.extractIsoDate(app);
                        return stageSum + (inRange(iso) ? (Number(payment.paid) || 0) : 0);
                    }, 0);
                    const unloggedPaid = Math.max(0, (Number(app.totalPaidHistory) || 0) - stagePaymentsTotal);
                    return sum + collectedInRange + (inRange(this.extractIsoDate(app)) ? unloggedPaid : 0);
                }
                const iso = this.extractIsoDate(app);
                const collected = app.totalPaidHistory ?? app.paidAmount ?? 0;
                return sum + (inRange(iso) ? (Number(collected) || 0) : 0);
            }, 0);
            let totalFawryRemitted = remittances.reduce((sum, r) => sum + (r.amount || 0), 0);
            let netAppsProfit = totalAppsCollected - totalFawryRemitted;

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
                netSalesAndPrintProfit,
                totalAppsCollected,
                totalFawryRemitted,
                netAppsProfit,
                totalCvRevenue,
                totalExpenses,
                netTotalProfit,
                totalMarketDebt,
                fromDate,
                toDate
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
            const previousDebt = Math.max(0, parseFloat(app.remainingDebt) || 0);

            const comp = (this.data.competitions || []).find(c => c.id === app.competitionId);
            const targetStage = comp ? comp.stages.find(s => s.id === stageId || s.id === parseInt(stageId)) : null;

            if (targetStage) {
                app.currentStageId = targetStage.id;
                app.currentStageName = targetStage.name;
                app.stagePrice = parseFloat(targetStage.price) || 0;
            }

            const isOnline = paymentMethod === 'فودافون كاش' || paymentMethod === 'إنستا باي' || paymentMethod === 'تحويل إلكتروني';
            const stagePrice = this.assertValidNumber(app.stagePrice ?? 0, { label: 'سعر المرحلة' });
            const paid = isOnline ? stagePrice : 0;
            app.paidAmount = paid;
            app.remainingDebt = isOnline ? previousDebt : previousDebt + stagePrice;

            if (!isOnline && stagePrice > 0 && app.clientId) {
                const client = this.data.clients.find(item => item.id === app.clientId);
                if (client) client.totalDebt = (parseFloat(client.totalDebt) || 0) + stagePrice;
            }

            app.status = isOnline ? 'قيد مراجعة الدفع' : 'بانتظار الحضور للدفع بالمكتبة';
            app.paymentMethod = paymentMethod || (isOnline ? 'فودافون كاش' : 'كاش');
            app.lastMessage = isOnline 
                ? 'تم استلام أوراق وسكرين شوت تحويل المرحلة التالية، وجاري المراجعة من قِبل الموظف'
                : 'تم تسجيل رغبتك بالانتقال للمرحلة التالية، يرجى التوجه لمقر المكتبة لسداد الرسوم والبدء';

            if (attachments && attachments.length > 0) {
                app.attachments = (app.attachments || []).concat(attachments.map(attachment => ({
                    ...attachment,
                    name: String(attachment.name || ''),
                    url: Security.safeUrl(attachment.url, '')
                })));
            }
            if (transactionProof) {
                app.attachments = app.attachments || [];
                app.attachments.push({
                    name: String(transactionProof.name || 'إيصال_تحويل_المرحلة_التالية.jpg'),
                    url: Security.safeUrl(transactionProof.url || transactionProof, ''),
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
