
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
    createApplicationService,
    ApplicationServiceError,
    type ApplicationRepository,
    type Application,
} from "./application.service";

const mockApplication: Application = {
    id: 1,
    user_id: null,
    company: "Razorpay",
    role: "Backend Engineer",
    location: "Bangalore",
    status: "saved",
    job_url: null,
    notes: null,
    applied_at: null,
    created_at: "2026-12-02T10:00:00.000Z",
    updated_at: "2026-12-02T10:00:00.000Z",
};

describe("Application Service", () => {
    let repository: ApplicationRepository;
    let service: ReturnType<typeof createApplicationService>;

    beforeEach(() => {
        repository = {
            create: vi.fn().mockResolvedValue(mockApplication),
            findMany: vi.fn().mockResolvedValue([mockApplication]),
            findById: vi.fn().mockResolvedValue(mockApplication),
            updateStatus: vi.fn().mockResolvedValue({
                ...mockApplication,
                status: "interview",
            }),
            delete: vi.fn().mockResolvedValue(true),
        };

        service = createApplicationService(repository);
    });

    it("should create an application", async () => {
        const result = await service.create({
            company: "Razorpay",
            role: "Backend Engineer",
        });

        expect(result.company).toBe("Razorpay");
        expect(repository.create).toHaveBeenCalledOnce();
    });

    it("should reject an empty company name", async () => {
        await expect(
            service.create({
                company: "",
                role: "Backend Engineer",
            })
        ).rejects.toBeInstanceOf(ApplicationServiceError);

        expect(repository.create).not.toHaveBeenCalled();
    });

    it("should list applications", async () => {
        const result = await service.list();

        expect(result).toHaveLength(1);
        expect(result[0].company).toBe("Razorpay");
    });

    it("should retrieve an application by ID", async () => {
        const result = await service.getById(1);

        expect(result.id).toBe(1);
        expect(repository.findById).toHaveBeenCalledWith(1, null);
    });

    it("should update application status", async () => {
        const result = await service.updateStatus(1, "interview");

        expect(result.status).toBe("interview");
    });

    it("should reject an invalid application ID", async () => {
        await expect(
            service.getById(-1)
        ).rejects.toBeInstanceOf(ApplicationServiceError);
    });

    it("should delete an application", async () => {
        await expect(service.delete(1)).resolves.toBeUndefined();

        expect(repository.delete).toHaveBeenCalledWith(1, null);
    });

    it("should report an application that does not exist", async () => {
        vi.mocked(repository.findById).mockResolvedValue(null);

        await expect(
            service.getById(999)
        ).rejects.toMatchObject({
            code: "APPLICATION_NOT_FOUND",
        });
    });
});
